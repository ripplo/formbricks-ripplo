import { consistency, defineState, setup, source } from "@ripplo/testing";
import { z } from "zod/v4";

const appStateSchema = z.object({
  organizations: setup.record(
    z.object({
      id: setup.generated(z.string()),
      name: setup.value(z.string()),
    })
  ),
  users: setup.record(
    z.object({
      email: setup.value(z.email()),
      id: setup.generated(z.string()),
      name: setup.value(z.string()),
      organizationId: setup.value(z.string()),
      password: z.string(),
      locale: setup.value(
        z.enum([
          "de-DE",
          "en-US",
          "es-ES",
          "fr-FR",
          "hu-HU",
          "ja-JP",
          "nl-NL",
          "pt-BR",
          "pt-PT",
          "ro-RO",
          "ru-RU",
          "sv-SE",
          "tr-TR",
          "zh-Hans-CN",
          "zh-Hant-TW",
        ])
      ),
      role: setup.value(z.enum(["owner", "manager", "member", "billing"])),
    })
  ),
  workspaces: setup.record(
    z.object({
      id: setup.generated(z.string()),
      name: setup.value(z.string()),
      organizationId: setup.value(z.string()),
      brandColor: setup.value(z.enum(["1e40af", "dc2626", "16a34a", "7c3aed", "ea580c"])),
    })
  ),
  surveys: setup.record(
    z.object({
      displayOption: setup.value(
        z.enum(["displayOnce", "displayMultiple", "displaySome", "respondMultiple"])
      ),
      firstQuestionHeadline: setup.value(z.string()),
      blockCount: consistency.eventual(z.number().int().min(0)),
      logicRuleCount: consistency.eventual(z.number().int().min(0)),
      endingHeadline: setup.value(z.string()),
      endingRedirectUrl: z.string().nullable(),
      id: setup.generated(z.string()),
      name: setup.value(z.string()),
      pin: setup.value(z.string().length(4).nullable()),
      questionCount: setup.value(consistency.eventual(z.number().int().min(1).max(3))),
      firstQuestionRequired: setup.value(z.boolean()),
      responseLimit: setup.value(z.number().int().min(1).nullable()),
      slug: setup.value(z.string().nullable()),
      singleUseEnabled: setup.value(z.boolean()),
      status: setup.value(z.enum(["draft", "inProgress", "paused", "completed"])),
      type: setup.value(z.enum(["link", "app"])),
      welcomeCardEnabled: setup.value(z.boolean()),
      workspaceId: setup.value(z.string()),
    })
  ),
  responses: setup.record(
    z.object({
      answer: setup.value(z.string()),
      finished: setup.value(z.boolean()),
      id: setup.generated(z.string()),
      surveyId: setup.value(z.string()),
    })
  ),
  invites: setup.record(
    z.object({
      email: setup.value(z.email()),
      id: setup.generated(z.string()),
      invitedByUserId: setup.value(z.string()),
      name: setup.value(z.string()),
      organizationId: setup.value(z.string()),
      role: setup.value(z.enum(["owner", "manager", "member", "billing"])),
    })
  ),
  apiKeys: setup.record(
    z.object({
      id: setup.generated(z.string()),
      label: setup.value(z.string()),
      organizationId: setup.value(z.string()),
    })
  ),
  tags: setup.record(
    z.object({
      id: setup.generated(z.string()),
      name: setup.value(z.string()),
      workspaceId: setup.value(z.string()),
    })
  ),
  responseTags: setup.record(
    z.object({
      id: setup.generated(z.string()),
      responseId: setup.value(z.string()),
      tagId: setup.value(z.string()),
    })
  ),
  surveyAlerts: setup.record(
    z.object({
      id: setup.generated(z.string()),
      surveyId: setup.value(z.string()),
      userId: setup.value(z.string()),
      enabled: setup.value(z.boolean()),
    })
  ),
  actionClasses: setup.record(
    z.object({
      id: setup.generated(z.string()),
      name: setup.value(z.string()),
      type: setup.value(z.enum(["code", "noCode"])),
      noCodeBehavior: z
        .enum(["click", "pageView", "exitIntent", "fiftyPercentScroll", "pageDwell"])
        .nullable(),
      workspaceId: setup.value(z.string()),
    })
  ),
  webhooks: setup.record(
    z.object({
      id: setup.generated(z.string()),
      name: setup.value(z.string()),
      url: setup.value(z.url()),
      workspaceId: setup.value(z.string()),
    })
  ),
});

export type TAppState = z.output<typeof appStateSchema>;

export const state = defineState(
  z.object({
    app: source.http(appStateSchema),
  })
);

export const {
  actionClasses,
  apiKeys,
  invites,
  organizations,
  responseTags,
  responses,
  surveyAlerts,
  surveys,
  tags,
  users,
  webhooks,
  workspaces,
} = state.app;
