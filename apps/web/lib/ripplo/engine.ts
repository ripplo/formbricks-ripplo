import "server-only";
import { createId } from "@paralleldrive/cuid2";
import { type Session, createAuthenticationEngine, createStateSourceEngine } from "@ripplo/testing/engine";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@formbricks/database";
import { Prisma } from "@formbricks/database/prisma";
import { getTextContent } from "@formbricks/types/surveys/validation";
import { hashSecret } from "@/lib/crypto";
import { clearRunScope, readRunOrganizations, recordOrganization } from "@/lib/ripplo/run-scope";
import { RIPPLO_ACTOR_PASSWORD, readSessionUserId, signInAs } from "@/lib/ripplo/session";
import { type TAppState, state } from "../../../../.ripplo/state";

export const appStateEngine = createStateSourceEngine(state.app, {
  read: ({ runId }) => readAppState(runId),
  setup: {
    records: {
      actionClasses: ({ input }) => createActionClass(input),
      apiKeys: ({ input }) => createApiKey(input),
      invites: ({ input }) => createInvite(input),
      organizations: ({ input, runId }) => createOrganization({ input, runId }),
      responseTags: ({ input }) => createResponseTag(input),
      responses: ({ input }) => createResponse(input),
      surveyAlerts: ({ input }) => createSurveyAlert(input),
      surveys: ({ input }) => createSurvey(input),
      tags: ({ input }) => createTag(input),
      users: ({ input }) => createUser(input),
      webhooks: ({ input }) => createWebhook(input),
      workspaces: ({ input }) => createWorkspace(input),
    },
  },
  teardown: ({ runId }) => teardownRun(runId),
});

export const userAuthenticationEngine = createAuthenticationEngine(state.app.users, {
  currentActor: ({ runId, session }) => readCurrentActor({ runId, session }),
  signIn: ({ actor }) => signInAs(actor.email),
});

type AppState = TAppState;
type AppUser = AppState["users"][string];
type AppSurvey = AppState["surveys"][string];

const readAppState = async (runId: string): Promise<AppState> => {
  const roots = [...(await readRunOrganizations(runId))];

  const inRunWorkspace = { workspace: { organizationId: { in: roots } } };
  const inRunSurvey = { survey: inRunWorkspace };

  const [
    actionClasses,
    organizations,
    memberships,
    workspaces,
    surveys,
    responses,
    invites,
    apiKeys,
    tags,
    responseTags,
    webhooks,
  ] = await Promise.all([
    prisma.actionClass.findMany({
      select: { id: true, name: true, noCodeConfig: true, type: true, workspaceId: true },
      where: inRunWorkspace,
    }),
    prisma.organization.findMany({
      select: { id: true, name: true },
      where: { id: { in: roots } },
    }),
    prisma.membership.findMany({
      select: {
        organizationId: true,
        role: true,
        user: { select: { email: true, id: true, locale: true, name: true, notificationSettings: true } },
      },
      where: { organizationId: { in: roots } },
    }),
    prisma.workspace.findMany({
      select: { id: true, name: true, organizationId: true, styling: true },
      where: { organizationId: { in: roots } },
    }),
    prisma.survey.findMany({
      select: {
        autoComplete: true,
        blocks: true,
        displayOption: true,
        endings: true,
        id: true,
        name: true,
        pin: true,
        singleUse: true,
        slug: true,
        status: true,
        type: true,
        welcomeCard: true,
        workspaceId: true,
      },
      where: inRunWorkspace,
    }),
    prisma.response.findMany({
      select: { data: true, finished: true, id: true, surveyId: true },
      where: inRunSurvey,
    }),
    prisma.invite.findMany({
      select: { creatorId: true, email: true, id: true, name: true, organizationId: true, role: true },
      where: { organizationId: { in: roots } },
    }),
    prisma.apiKey.findMany({
      select: { id: true, label: true, organizationId: true },
      where: { organizationId: { in: roots } },
    }),
    prisma.tag.findMany({
      select: { id: true, name: true, workspaceId: true },
      where: inRunWorkspace,
    }),
    prisma.tagsOnResponses.findMany({
      select: { responseId: true, tagId: true },
      where: { response: inRunSurvey },
    }),
    prisma.webhook.findMany({
      select: { id: true, name: true, url: true, workspaceId: true },
      where: inRunWorkspace,
    }),
  ]);

  const users: ReadonlyArray<AppUser> = memberships.map((membership) => ({
    email: membership.user.email,
    id: membership.user.id,
    locale: membership.user.locale,
    name: membership.user.name,
    organizationId: membership.organizationId,
    password: RIPPLO_ACTOR_PASSWORD,
    role: membership.role,
  }));

  const inRunSurveyIds = new Set(surveys.map((survey) => survey.id));
  const surveyAlerts: ReadonlyArray<AppState["surveyAlerts"][string]> = memberships.flatMap((membership) =>
    Object.entries(readAlertMap(membership.user.notificationSettings))
      .filter(([surveyId]) => inRunSurveyIds.has(surveyId))
      .map(([surveyId, enabled]) => ({
        id: surveyAlertId({ surveyId, userId: membership.user.id }),
        surveyId,
        userId: membership.user.id,
        enabled,
      }))
  );

  return {
    actionClasses: byId(
      actionClasses.map(({ noCodeConfig, ...actionClass }) => ({
        ...actionClass,
        noCodeBehavior: readNoCodeBehavior(noCodeConfig),
      }))
    ),
    apiKeys: byId(apiKeys),
    invites: byId(
      invites.map((invite) => ({
        email: invite.email,
        id: invite.id,
        invitedByUserId: invite.creatorId,
        name: requireInviteName(invite),
        organizationId: invite.organizationId,
        role: invite.role,
      }))
    ),
    organizations: byId(organizations),
    responseTags: byId(
      responseTags.map((responseTag) => ({
        id: responseTagId(responseTag),
        responseId: responseTag.responseId,
        tagId: responseTag.tagId,
      }))
    ),
    responses: byId(
      responses.map((response) => {
        const survey = surveys.find((candidate) => candidate.id === response.surveyId);
        return {
          answer: survey === undefined ? "" : readAnswer(response.data, readFirstElementId(survey.blocks)),
          finished: response.finished,
          id: response.id,
          surveyId: response.surveyId,
        };
      })
    ),
    surveys: byId(
      surveys.map((survey) => ({
        blockCount: readBlockCount(survey.blocks),
        logicRuleCount: readLogicRuleCount(survey.blocks),
        firstQuestionHeadline: readFirstQuestionHeadline(survey.blocks),
        firstQuestionRequired: readFirstQuestionRequired(survey.blocks),
        endingHeadline: readEndingHeadline(survey.endings),
        endingRedirectUrl: readEndingRedirectUrl(survey.endings),
        displayOption: survey.displayOption,
        id: survey.id,
        name: survey.name,
        pin: survey.pin,
        questionCount: readQuestionCount(survey.blocks),
        responseLimit: survey.autoComplete,
        singleUseEnabled: readSingleUseEnabled(survey.singleUse),
        slug: survey.slug,
        status: survey.status,
        type: survey.type,
        welcomeCardEnabled: readWelcomeCardEnabled(survey.welcomeCard),
        workspaceId: survey.workspaceId,
      }))
    ),
    surveyAlerts: byId(surveyAlerts),
    tags: byId(tags),
    users: byId(users),
    webhooks: byId(webhooks.map((webhook) => ({ ...webhook, name: requireWebhookName(webhook) }))),
    workspaces: byId(
      workspaces.map(({ id, name, organizationId, styling }) => ({
        id,
        name,
        organizationId,
        brandColor: readBrandColor(styling),
      }))
    ),
  };
};

const byId = <Row extends { id: string }>(rows: ReadonlyArray<Row>): Record<string, Row> =>
  Object.fromEntries(rows.map((row) => [row.id, row]));

const responseTagId = ({ responseId, tagId }: { responseId: string; tagId: string }): string =>
  `${responseId}:${tagId}`;

const surveyAlertId = ({ surveyId, userId }: { surveyId: string; userId: string }): string =>
  `${userId}:${surveyId}`;

const ZUserNotificationSettings = z.object({
  alert: z.record(z.string(), z.boolean()).optional(),
  unsubscribedOrganizationIds: z.array(z.string()).optional(),
});

const readNotificationSettings = (notificationSettings: unknown): z.infer<typeof ZUserNotificationSettings> =>
  ZUserNotificationSettings.safeParse(notificationSettings).data ?? {};

const readAlertMap = (notificationSettings: unknown): Record<string, boolean> =>
  readNotificationSettings(notificationSettings).alert ?? {};

const ZSurveyBlocks = z.array(
  z.object({
    elements: z.array(
      z.object({ headline: z.object({ default: z.string() }), id: z.string(), required: z.boolean() })
    ),
    logic: z.array(z.unknown()).optional(),
  })
);

const ZResponseData = z.record(z.string(), z.unknown());

const readFirstQuestionHeadline = (blocks: unknown): string => {
  const parsed = ZSurveyBlocks.safeParse(blocks);
  if (!parsed.success) return "";

  const firstElement = parsed.data[0]?.elements[0];
  if (firstElement === undefined) return "";

  return getTextContent(firstElement.headline.default);
};

const ZWorkspaceBrandColor = z.object({ brandColor: z.object({ light: z.string() }).optional() });

const DEFAULT_BRAND_COLOR = "1e40af";

const readBrandColor = (styling: unknown): string => {
  const parsed = ZWorkspaceBrandColor.safeParse(styling);
  if (!parsed.success) {
    throw new Error("Workspace styling is not an object — outside the modeled state space");
  }
  return (parsed.data.brandColor?.light ?? `#${DEFAULT_BRAND_COLOR}`).replace(/^#/, "");
};

const ZSurveyWelcomeCard = z.object({ enabled: z.boolean() });

const readWelcomeCardEnabled = (welcomeCard: unknown): boolean => {
  const parsed = ZSurveyWelcomeCard.safeParse(welcomeCard);
  if (!parsed.success) {
    throw new Error("Survey welcomeCard has no `enabled` flag — outside the modeled state space");
  }
  return parsed.data.enabled;
};

const ZSurveySingleUse = z.object({ enabled: z.boolean() });

const readSingleUseEnabled = (singleUse: unknown): boolean => {
  if (singleUse === null || singleUse === undefined) return false;

  const parsed = ZSurveySingleUse.safeParse(singleUse);
  if (!parsed.success) {
    throw new Error("Survey singleUse has no `enabled` flag — outside the modeled state space");
  }
  return parsed.data.enabled;
};

const ZSurveyEndings = z.array(
  z.object({ headline: z.object({ default: z.string() }).optional(), url: z.string().optional() })
);

const readEndingRedirectUrl = (endings: unknown): string | null => {
  const parsed = ZSurveyEndings.safeParse(endings);
  if (!parsed.success) return null;

  return parsed.data[0]?.url ?? null;
};

const readEndingHeadline = (endings: unknown): string => {
  const parsed = ZSurveyEndings.safeParse(endings);
  if (!parsed.success) return "";

  const headline = parsed.data[0]?.headline;
  if (headline === undefined) return "";

  return getTextContent(headline.default);
};

const readQuestionCount = (blocks: unknown): number => {
  const parsed = ZSurveyBlocks.safeParse(blocks);
  if (!parsed.success) return 0;

  return parsed.data.reduce((total, block) => total + block.elements.length, 0);
};

const readFirstQuestionRequired = (blocks: unknown): boolean => {
  const parsed = ZSurveyBlocks.safeParse(blocks);
  if (!parsed.success) return false;

  return parsed.data[0]?.elements[0]?.required ?? false;
};

const readBlockCount = (blocks: unknown): number => {
  const parsed = ZSurveyBlocks.safeParse(blocks);
  if (!parsed.success) return 0;

  return parsed.data.length;
};

const readNoCodeBehavior = (noCodeConfig: unknown): AppState["actionClasses"][string]["noCodeBehavior"] => {
  const parsed = ZNoCodeConfig.safeParse(noCodeConfig);
  if (!parsed.success) return null;

  return parsed.data.type;
};

const ZNoCodeConfig = z.object({
  type: z.enum(["click", "pageView", "exitIntent", "fiftyPercentScroll", "pageDwell"]),
});

const readLogicRuleCount = (blocks: unknown): number => {
  const parsed = ZSurveyBlocks.safeParse(blocks);
  if (!parsed.success) return 0;

  return parsed.data.reduce((total, block) => total + (block.logic?.length ?? 0), 0);
};

const readFirstElementId = (blocks: unknown): string => {
  const parsed = ZSurveyBlocks.safeParse(blocks);
  const firstElement = parsed.success ? parsed.data[0]?.elements[0] : undefined;
  if (firstElement === undefined) {
    throw new Error("Cannot answer a survey that has no question — check the survey's blocks.");
  }

  return firstElement.id;
};

const readAnswer = (data: unknown, questionElementId: string): string => {
  const parsed = ZResponseData.safeParse(data);
  if (!parsed.success) return "";

  const value = parsed.data[questionElementId];

  return typeof value === "string" ? value : "";
};

const createOrganization = async ({
  input,
  runId,
}: {
  input: { name: string };
  runId: string;
}): Promise<AppState["organizations"][string]> => {
  const organization = await prisma.organization.create({
    data: {
      billing: {
        create: {
          limits: { monthly: { responses: 1500 }, workspaces: 3 },
          stripeCustomerId: null,
          usageCycleAnchor: new Date(),
        },
      },
      name: input.name,
    },
    select: { id: true, name: true },
  });

  await recordOrganization({ organizationId: organization.id, runId });

  return organization;
};

const createUser = async (input: {
  email: string;
  locale: AppUser["locale"];
  name: string;
  organizationId: string;
  role: AppUser["role"];
}): Promise<AppUser> => {
  const password = await hashSecret(RIPPLO_ACTOR_PASSWORD);
  const id = createId();

  const user = await prisma.user.create({
    data: {
      accounts: { create: { password, provider: "credential", providerAccountId: id, type: "credential" } },
      email: input.email,
      emailVerified: true,
      id,
      locale: input.locale,
      memberships: { create: { organizationId: input.organizationId, role: input.role } },
      name: input.name,
      password,
    },
    select: { email: true, id: true, locale: true, name: true },
  });

  return {
    ...user,
    organizationId: input.organizationId,
    password: RIPPLO_ACTOR_PASSWORD,
    role: input.role,
  };
};

const createWorkspace = async (input: {
  brandColor: string;
  name: string;
  organizationId: string;
}): Promise<AppState["workspaces"][string]> => {
  const workspace = await prisma.workspace.create({
    data: {
      contactAttributeKeys: {
        create: [
          { isUnique: true, key: "email", name: "Email", type: "default" },
          { isUnique: false, key: "firstName", name: "First Name", type: "default" },
          { isUnique: false, key: "lastName", name: "Last Name", type: "default" },
          { isUnique: true, key: "userId", name: "userId", type: "default" },
        ],
      },
      name: input.name,
      organizationId: input.organizationId,
      styling: { allowStyleOverwrite: true, brandColor: { light: `#${input.brandColor}` } },
    },
    select: { id: true, name: true, organizationId: true, styling: true },
  });

  return {
    id: workspace.id,
    name: workspace.name,
    organizationId: workspace.organizationId,
    brandColor: input.brandColor,
  };
};

const createSurvey = async (input: {
  displayOption: AppSurvey["displayOption"];
  endingHeadline: string;
  firstQuestionHeadline: string;
  firstQuestionRequired: boolean;
  name: string;
  pin: string | null;
  questionCount: number;
  responseLimit: number | null;
  singleUseEnabled: boolean;
  slug: string | null;
  status: AppSurvey["status"];
  type: AppSurvey["type"];
  welcomeCardEnabled: boolean;
  workspaceId: string;
}): Promise<AppSurvey> => {
  const content = buildSurveyContent({
    endingHeadline: input.endingHeadline,
    firstElementRequired: input.firstQuestionRequired,
    headline: input.firstQuestionHeadline,
    questionCount: input.questionCount,
  });

  const survey = await prisma.survey.create({
    data: {
      autoComplete: input.responseLimit,
      blocks: content.blocks,
      displayOption: input.displayOption,
      endings: content.endings,
      name: input.name,
      pin: input.pin,
      singleUse: { enabled: input.singleUseEnabled, isEncrypted: input.singleUseEnabled },
      slug: input.slug,
      status: input.status,
      type: input.type,
      welcomeCard: buildWelcomeCard(input.welcomeCardEnabled),
      workspaceId: input.workspaceId,
    },
    select: {
      displayOption: true,
      id: true,
      name: true,
      pin: true,
      slug: true,
      status: true,
      type: true,
      workspaceId: true,
    },
  });

  return {
    ...survey,
    blockCount: readBlockCount(content.blocks),
    logicRuleCount: readLogicRuleCount(content.blocks),
    endingRedirectUrl: readEndingRedirectUrl(content.endings),
    endingHeadline: input.endingHeadline,
    firstQuestionHeadline: input.firstQuestionHeadline,
    firstQuestionRequired: input.firstQuestionRequired,
    questionCount: input.questionCount,
    responseLimit: input.responseLimit,
    singleUseEnabled: input.singleUseEnabled,
    welcomeCardEnabled: input.welcomeCardEnabled,
  };
};

const buildWelcomeCard = (enabled: boolean): Prisma.InputJsonValue => ({
  buttonLabel: { default: "Next" },
  enabled,
  headline: { default: "Welcome!" },
  showResponseCount: false,
  subheader: { default: "Thanks for providing your feedback - let’s go!" },
  timeToFinish: false,
});

const buildSurveyContent = ({
  endingHeadline,
  firstElementRequired,
  headline,
  questionCount,
}: {
  endingHeadline: string;
  firstElementRequired: boolean;
  headline: string;
  questionCount: number;
}): { blocks: Prisma.InputJsonValue[]; endings: Prisma.InputJsonValue[] } => ({
  blocks: [
    {
      buttonLabel: { default: "Next" },
      elements: Array.from({ length: questionCount }, (_, index) => ({
        charLimit: { enabled: false },
        headline: { default: index === 0 ? headline : `Question ${index + 1} ${createId()}` },
        id: createId(),
        inputType: "text",
        placeholder: { default: "Type your answer here…" },
        required: index === 0 ? firstElementRequired : true,
        type: "openText",
      })),
      id: createId(),
      name: "Block 1",
    },
  ],
  endings: [
    {
      buttonLabel: { default: "Create your own Survey" },
      buttonLink: "https://formbricks.com",
      headline: { default: endingHeadline },
      id: createId(),
      subheader: { default: "We appreciate your feedback." },
      type: "endScreen",
    },
  ],
});

const createResponse = async (input: {
  answer: string;
  finished: boolean;
  surveyId: string;
}): Promise<AppState["responses"][string]> => {
  const survey = await prisma.survey.findUniqueOrThrow({
    select: { blocks: true },
    where: { id: input.surveyId },
  });

  const response = await prisma.response.create({
    data: {
      data: { [readFirstElementId(survey.blocks)]: input.answer },
      finished: input.finished,
      surveyId: input.surveyId,
    },
    select: { finished: true, id: true, surveyId: true },
  });

  return { ...response, answer: input.answer };
};

const createInvite = async (input: {
  email: string;
  invitedByUserId: string;
  name: string;
  organizationId: string;
  role: AppUser["role"];
}): Promise<AppState["invites"][string]> => {
  const invite = await prisma.invite.create({
    data: {
      creatorId: input.invitedByUserId,
      email: input.email,
      expiresAt: inviteExpiry(),
      name: input.name,
      organizationId: input.organizationId,
      role: input.role,
    },
    select: { creatorId: true, email: true, id: true, name: true, organizationId: true, role: true },
  });

  return {
    email: invite.email,
    id: invite.id,
    invitedByUserId: invite.creatorId,
    name: requireInviteName(invite),
    organizationId: invite.organizationId,
    role: invite.role,
  };
};

const requireInviteName = (invite: { id: string; name: string | null }): string => {
  if (invite.name === null) {
    throw new Error(`Invite ${invite.id} has no name — outside the modeled state space`);
  }
  return invite.name;
};

const requireWebhookName = (webhook: { id: string; name: string | null }): string => {
  if (webhook.name === null) {
    throw new Error(`Webhook ${webhook.id} has no name — outside the modeled state space`);
  }
  return webhook.name;
};

const INVITE_VALID_DAYS = 7;

const inviteExpiry = (): Date => new Date(Date.now() + INVITE_VALID_DAYS * 24 * 60 * 60 * 1000);

const createActionClass = async (input: {
  name: string;
  type: AppState["actionClasses"][string]["type"];
  workspaceId: string;
}): Promise<AppState["actionClasses"][string]> => {
  const actionClass = await prisma.actionClass.create({
    data: {
      key: input.type === "code" ? input.name : null,
      name: input.name,
      noCodeConfig: input.type === "noCode" ? { type: "pageView", urlFilters: [] } : undefined,
      type: input.type,
      workspaceId: input.workspaceId,
    },
    select: { id: true, name: true, noCodeConfig: true, type: true, workspaceId: true },
  });

  const { noCodeConfig, ...row } = actionClass;

  return { ...row, noCodeBehavior: readNoCodeBehavior(noCodeConfig) };
};

const createApiKey = async (input: {
  label: string;
  organizationId: string;
}): Promise<AppState["apiKeys"][string]> => {
  const hashedKey = await hashSecret(randomBytes(32).toString("hex"));

  const apiKey = await prisma.apiKey.create({
    data: { hashedKey, label: input.label, organizationId: input.organizationId },
    select: { id: true, label: true, organizationId: true },
  });

  return apiKey;
};

const createTag = async (input: { name: string; workspaceId: string }): Promise<AppState["tags"][string]> => {
  const tag = await prisma.tag.create({
    data: { name: input.name, workspaceId: input.workspaceId },
    select: { id: true, name: true, workspaceId: true },
  });

  return tag;
};

const createResponseTag = async (input: {
  responseId: string;
  tagId: string;
}): Promise<AppState["responseTags"][string]> => {
  const responseTag = await prisma.tagsOnResponses.create({
    data: { responseId: input.responseId, tagId: input.tagId },
    select: { responseId: true, tagId: true },
  });

  return { ...responseTag, id: responseTagId(responseTag) };
};

const createSurveyAlert = async (input: {
  surveyId: string;
  userId: string;
  enabled: boolean;
}): Promise<AppState["surveyAlerts"][string]> => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: input.userId },
    select: { notificationSettings: true },
  });
  const settings = readNotificationSettings(user.notificationSettings);

  await prisma.user.update({
    where: { id: input.userId },
    data: {
      notificationSettings: { ...settings, alert: { ...settings.alert, [input.surveyId]: input.enabled } },
    },
  });

  return {
    id: surveyAlertId({ surveyId: input.surveyId, userId: input.userId }),
    surveyId: input.surveyId,
    userId: input.userId,
    enabled: input.enabled,
  };
};

const createWebhook = async (input: {
  name: string;
  url: string;
  workspaceId: string;
}): Promise<AppState["webhooks"][string]> => {
  const webhook = await prisma.webhook.create({
    data: { name: input.name, url: input.url, workspaceId: input.workspaceId },
    select: { id: true, name: true, url: true, workspaceId: true },
  });

  return webhook;
};

const teardownRun = async (runId: string): Promise<void> => {
  const roots = [...(await readRunOrganizations(runId))];

  const memberships = await prisma.membership.findMany({
    select: { userId: true },
    where: { organizationId: { in: roots } },
  });

  await prisma.organization.deleteMany({ where: { id: { in: roots } } });
  await prisma.user.deleteMany({ where: { id: { in: memberships.map((membership) => membership.userId) } } });

  await clearRunScope(runId);
};

const readCurrentActor = async ({
  runId,
  session,
}: {
  runId: string;
  session: Session;
}): Promise<AppUser | null> => {
  const userId = await readSessionUserId(session);
  if (userId === null) return null;

  const roots = [...(await readRunOrganizations(runId))];

  const membership = await prisma.membership.findFirst({
    select: {
      organizationId: true,
      role: true,
      user: { select: { email: true, id: true, locale: true, name: true } },
    },
    where: { organizationId: { in: roots }, userId },
  });
  if (membership === null) return null;

  return {
    email: membership.user.email,
    id: membership.user.id,
    locale: membership.user.locale,
    name: membership.user.name,
    organizationId: membership.organizationId,
    password: RIPPLO_ACTOR_PASSWORD,
    role: membership.role,
  };
};
