import { changeOwnEmail } from "./account/change-own-email";
import { deleteOwnAccount } from "./account/delete-own-account";
import { switchDisplayLanguage } from "./account/switch-display-language";
import { turnOffEmailAlertsForSurvey } from "./account/turn-off-email-alerts-for-survey";
import { updateProfileName } from "./account/update-profile-name";
import { signInWithEmailAndPassword } from "./auth/sign-in-with-email-and-password";
import { createApiKey } from "./organization/create-api-key";
import { deleteApiKey } from "./organization/delete-api-key";
import { inviteMember } from "./organization/invite-member";
import { pruneMembers } from "./organization/prune-members";
import { renameApiKey } from "./organization/rename-api-key";
import { renameOrganization } from "./organization/rename-organization";
import { revokeAPendingInvite } from "./organization/revoke-a-pending-invite";
import { answerLinkSurvey } from "./respondent/answer-link-survey";
import { answerLinkSurveyWithWelcomeCard } from "./respondent/answer-link-survey-with-welcome-card";
import { addQuestionToDraftSurvey } from "./survey/editor/add-question-to-draft-survey";
import { changeSurveyRecontactDisplayOption } from "./survey/editor/change-survey-recontact-display-option";
import { editEndingCard } from "./survey/editor/edit-ending-card";
import { enableWelcomeCardOfDraftSurvey } from "./survey/editor/enable-welcome-card";
import { limitDraftSurveyResponses } from "./survey/editor/limit-draft-survey-responses";
import { protectSurveyWithPin } from "./survey/editor/protect-survey-with-pin";
import { redirectRespondentsWhenTheyFinish } from "./survey/editor/redirect-respondents-when-they-finish";
import { removeQuestionFromDraftSurvey } from "./survey/editor/remove-question-from-draft-survey";
import { requireAnAnswerToAQuestion } from "./survey/editor/require-an-answer-to-a-question";
import { reviseDraftSurvey } from "./survey/editor/revise-draft-survey";
import { routePastABlockWithLogic } from "./survey/editor/route-past-a-block-with-logic";
import { completeRunningSurvey } from "./survey/lifecycle/complete-running-survey";
import { copySurveyToAnotherWorkspace } from "./survey/lifecycle/copy-survey-to-another-workspace";
import { createAnotherSurvey } from "./survey/lifecycle/create-another-survey";
import { createFirstSurvey } from "./survey/lifecycle/create-first-survey";
import { deleteSurvey } from "./survey/lifecycle/delete-survey";
import { duplicateSurvey } from "./survey/lifecycle/duplicate-survey";
import { giveSurveyCustomShareUrl } from "./survey/lifecycle/give-survey-custom-share-url";
import { pauseRunningSurvey } from "./survey/lifecycle/pause-running-survey";
import { publishDraftSurvey } from "./survey/lifecycle/publish-draft-survey";
import { switchToSingleUseLinks } from "./survey/lifecycle/switch-to-single-use-links";
import { deleteResponse } from "./survey/responses/delete-response";
import { removeResponseTag } from "./survey/responses/remove-response-tag";
import { tagAResponse } from "./survey/responses/tag-a-response";
import { createNoCodeAction } from "./workspace/create-no-code-action";
import { createPageViewAction } from "./workspace/create-page-view-action";
import { createWorkspace } from "./workspace/create-workspace";
import { deleteWebhook } from "./workspace/delete-webhook";
import { deleteWorkspace } from "./workspace/delete-workspace";
import { renameWorkspace } from "./workspace/rename-workspace";
import { restyleWorkspaceTheme } from "./workspace/restyle-workspace-theme";
import { deleteTag } from "./workspace/tags/delete-tag";
import { mergeTags } from "./workspace/tags/merge-tags";
import { renameTag } from "./workspace/tags/rename-tag";

export const workflows = [
  switchDisplayLanguage,
  changeOwnEmail,
  deleteOwnAccount,
  turnOffEmailAlertsForSurvey,
  updateProfileName,
  signInWithEmailAndPassword,
  createApiKey,
  deleteApiKey,
  inviteMember,
  pruneMembers,
  renameApiKey,
  renameOrganization,
  revokeAPendingInvite,
  answerLinkSurvey,
  answerLinkSurveyWithWelcomeCard,
  addQuestionToDraftSurvey,
  changeSurveyRecontactDisplayOption,
  editEndingCard,
  enableWelcomeCardOfDraftSurvey,
  limitDraftSurveyResponses,
  protectSurveyWithPin,
  redirectRespondentsWhenTheyFinish,
  removeQuestionFromDraftSurvey,
  requireAnAnswerToAQuestion,
  reviseDraftSurvey,
  routePastABlockWithLogic,
  completeRunningSurvey,
  copySurveyToAnotherWorkspace,
  createAnotherSurvey,
  createFirstSurvey,
  deleteSurvey,
  duplicateSurvey,
  giveSurveyCustomShareUrl,
  pauseRunningSurvey,
  publishDraftSurvey,
  switchToSingleUseLinks,
  deleteResponse,
  removeResponseTag,
  tagAResponse,
  createNoCodeAction,
  createPageViewAction,
  createWorkspace,
  deleteWebhook,
  deleteWorkspace,
  renameWorkspace,
  restyleWorkspaceTheme,
  deleteTag,
  mergeTags,
  renameTag,
] as const;
