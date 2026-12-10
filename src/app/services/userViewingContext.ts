import {
    comparatorFromOrderedValues,
    CS_EXAM_BOARDS_BY_STAGE,
    DOCUMENT_TYPE,
    EXAM_BOARD,
    EXAM_BOARD_DEFAULT_OPTION,
    EXAM_BOARD_NULL_OPTIONS,
    isAda,
    isDefined,
    isFullyDefinedContext,
    isLoggedIn,
    isPhy,
    isSingleStageContext,
    isTutorOrAbove,
    LEARNING_STAGE_TO_STAGES,
    LearningStage,
    roleRequirements,
    siteSpecific,
    STAGE,
    STAGE_NULL_OPTIONS,
    stageLabelMap,
    STAGES_CS,
    stagesOrdered,
    useQueryParams,
} from ".";
import {
    AudienceContext,
    ContentBaseDTO,
    UserRole,
    Stage,
    UserContext,
    GameboardItem
} from "../../IsaacApiTypes";
import {useParams} from "react-router-dom";
import {
    AppState,
    selectors,
    useAppSelector
} from "../state";
import {GameboardContext, PageContextState, PotentialUser, AudienceView} from "../../IsaacAppTypes";
import {useContext, useMemo} from "react";
import {Immutable} from "immer";

export interface GameboardAndPathInfo {
    boardIdFromDTO?: string;
    contentsFromDTO?: GameboardItem[];
    boardIdFromQueryParams?: string;
    questionIdFromPath?: string;
}

export enum CONTEXT_SOURCE {
    TRANSIENT = "TRANSIENT",
    REGISTERED = "REGISTERED",
    GAMEBOARD = "GAMEBOARD",
    PAGE_CONTEXT = "PAGE_CONTEXT",
    DEFAULT = "DEFAULT",
    NOT_IMPLEMENTED = "NOT_IMPLEMENTED"
}

export interface UserViewingContext {
    contexts: UserContext[];
    isFixedContext: boolean;
    explanation: { stage: CONTEXT_SOURCE, examBoard: CONTEXT_SOURCE };
}

export function useUserViewingContext(): UserViewingContext {
    const queryParams = useQueryParams(true);

    const user = useAppSelector((state: AppState) => state && state.user);
    const {questionId} = useParams<{ questionId: string }>();
    const page = useAppSelector(selectors.doc.get);

    const registeredContexts = isLoggedIn(user) ? user.registeredContexts as UserContext[] : undefined;
    const transientUserContext = useAppSelector((state: AppState) => state?.transientUserContext);

    const isConceptPage = page && page !== 404 && page.type === DOCUMENT_TYPE.CONCEPT;
    const pageContext = useAppSelector(selectors.pageContext.context);

    let stageOverride: STAGE | undefined;
    let stageOverrideSource: CONTEXT_SOURCE | undefined;
    if (isConceptPage && pageContext) {
        if (isFullyDefinedContext(pageContext) && isSingleStageContext(pageContext)) {
            // The stage should not be overridden if it has been selected via the context picker
            if (!(pageContext.explanation?.stage === CONTEXT_SOURCE.REGISTERED && isDefined(transientUserContext?.stage))) {
                stageOverride = getStageFromLearningStage(pageContext.stage[0], registeredContexts);
                stageOverrideSource = pageContext.explanation?.stage;
            }
        }
    }

    const { id, contents } = useContext(GameboardContext) || {};

    return useMemo(() => {
        const gameboardAndPathInfo = { boardIdFromDTO: id, contentsFromDTO: contents, boardIdFromQueryParams: queryParams.board, questionIdFromPath: questionId };
        return calculateNewUserContext(transientUserContext || {}, registeredContexts, gameboardAndPathInfo, stageOverride, stageOverrideSource);
    }, [transientUserContext, registeredContexts, id, contents, queryParams.board, questionId, stageOverride, stageOverrideSource]);
}

// A learning stage may cover several stages (e.g. 11-14 = [Year 7&8, Year 9]). Prefer the first registered stage.
export const getStageFromLearningStage = (learningStage: LearningStage, registeredContexts?: UserContext[]): STAGE => {
    const stagesInLearningStage = LEARNING_STAGE_TO_STAGES[learningStage];
    return registeredContexts?.map(rc => rc.stage as STAGE).find(s => stagesInLearningStage.includes(s)) ?? stagesInLearningStage[0];
};

export const calculateNewUserContext = (transientUserContext: UserContext, registeredContexts?: UserContext[],
    gameboardAndPathInfo?: GameboardAndPathInfo, stageOverride?: STAGE, stageOverrideSource?: CONTEXT_SOURCE): UserViewingContext => {
    
    const contexts: UserContext[] = [];
    let stage: STAGE = STAGE.ALL;
    let examBoard: EXAM_BOARD = EXAM_BOARD_DEFAULT_OPTION;
    let isFixedContext: boolean = false;
    const explanation: UserViewingContext["explanation"] = {stage: CONTEXT_SOURCE.DEFAULT, examBoard: siteSpecific(CONTEXT_SOURCE.NOT_IMPLEMENTED, CONTEXT_SOURCE.DEFAULT)};

    if (isDefined(stageOverride)) {
        isFixedContext = stageOverrideSource === CONTEXT_SOURCE.PAGE_CONTEXT;
        explanation.stage = stageOverrideSource ?? CONTEXT_SOURCE.NOT_IMPLEMENTED;
        contexts.push({stage: stageOverride, examBoard});
    } else if (gameboardAndPathInfo?.questionIdFromPath && gameboardAndPathInfo?.boardIdFromQueryParams
        && gameboardAndPathInfo.boardIdFromDTO === gameboardAndPathInfo.boardIdFromQueryParams) {
        // Gameboard context is active
        const gameboardItem = gameboardAndPathInfo.contentsFromDTO?.filter(c => c.id === gameboardAndPathInfo.questionIdFromPath)[0];
        if (gameboardItem) {
            const gameboardDeterminedViews = determineAudienceViews(gameboardItem.audience);
            if (gameboardDeterminedViews.length > 0) {
                explanation.stage = CONTEXT_SOURCE.GAMEBOARD;
                if (gameboardDeterminedViews.length === 1) {
                    stage = gameboardDeterminedViews[0].stage as STAGE;
                }
                if (isAda) {
                    explanation.examBoard = CONTEXT_SOURCE.GAMEBOARD;
                    if (gameboardDeterminedViews.length === 1) {
                        examBoard = gameboardDeterminedViews[0].examBoard as EXAM_BOARD;
                    }
                }
            }
        }
        contexts.push({stage, examBoard});
    } else if (transientUserContext && (transientUserContext.stage || transientUserContext.examBoard)) {
        // Transient context is active
        if (transientUserContext.stage) {
            stage = transientUserContext.stage as STAGE;
            explanation.stage = CONTEXT_SOURCE.TRANSIENT;
        }
        if (isAda && transientUserContext.examBoard) {
            examBoard = transientUserContext.examBoard as EXAM_BOARD;
            explanation.examBoard = CONTEXT_SOURCE.TRANSIENT;
        }
        contexts.push({stage, examBoard});
    } else if (registeredContexts?.length) {
        // Registered context is active
        explanation.stage = CONTEXT_SOURCE.REGISTERED;
        if (isAda){
            // Registered contexts on Ada will define both stage and exam board
            explanation.examBoard = CONTEXT_SOURCE.REGISTERED;
        }
        // Registered contexts on phy don't have exam boards, so augment with ALL here
        const registeredContextsWithExamBoards = isPhy ? registeredContexts.map(rc => ({stage: rc.stage, examBoard: EXAM_BOARD.ALL})) : registeredContexts;
        contexts.push(...registeredContextsWithExamBoards);
    } else {
        // Use default context
        contexts.push({stage, examBoard});
    }

    return { contexts, isFixedContext, explanation };
};

export const hasDefaultPreferences = (contexts: UserContext[]): boolean => {
    return isAda && contexts.length === 1 && contexts[0].stage === STAGE.ALL && contexts[0].examBoard === EXAM_BOARD.ADA;
};

const _EXAM_BOARD_ITEM_OPTIONS = [ /* best not to export - use getFiltered */
    {label: "All Exam Boards", value: EXAM_BOARD.ALL},
    {label: "Ada CS (Default)", value: EXAM_BOARD.ADA},
    {label: "AQA", value: EXAM_BOARD.AQA},
    {label: "CIE", value: EXAM_BOARD.CIE},
    {label: "Edexcel", value: EXAM_BOARD.EDEXCEL},
    {label: "Eduqas", value: EXAM_BOARD.EDUQAS},
    {label: "OCR", value: EXAM_BOARD.OCR},
    {label: "WJEC", value: EXAM_BOARD.WJEC},
    {label: "Scotland", value: EXAM_BOARD.SQA},
];
interface ExamBoardFilterOptions {
    byUser?: Immutable<PotentialUser> | null;
    byStages?: STAGE[];
    byUserContexts?: UserContext[];
    includeNullOptions?: boolean;
}
export function getFilteredExamBoardOptions(filter?: ExamBoardFilterOptions) {
    return _EXAM_BOARD_ITEM_OPTIONS
        // by stage
        .filter(i =>
            !isDefined(filter?.byStages) || // ignore if not set
            i.value === EXAM_BOARD.ALL || // none does not get filtered by stage
            filter?.byStages.length === 0 || // if there are no stages to filter by all pass
            filter?.byStages.some(s => STAGE_NULL_OPTIONS.includes(s)) || // none in the stage level allows for all exam boards
            (STAGES_CS.some(s => filter?.byStages?.includes(s) && CS_EXAM_BOARDS_BY_STAGE[s].includes(i.value)))
        )
        // includeNullOptions flag
        .filter(i => filter?.includeNullOptions || !EXAM_BOARD_NULL_OPTIONS.includes(i.value))
        // by user account settings
        .filter(i =>
            // skip if null or logged out user
            !isLoggedIn(filter?.byUser) ||
            // user has a null option selected
            filter?.byUser.registeredContexts
                ?.filter(rc => !filter.byStages || filter.byStages.length === 0 || filter.byStages.includes(rc.stage as STAGE) || STAGE_NULL_OPTIONS.includes(rc.stage as STAGE))
                .some(rc => EXAM_BOARD_NULL_OPTIONS.includes(rc.examBoard as EXAM_BOARD)) ||
            // stage is one of registered context selections
            filter?.byUser.registeredContexts
                ?.filter(rc => !filter.byStages || filter.byStages.length === 0 || filter.byStages.includes(rc.stage as STAGE) || STAGE_NULL_OPTIONS.includes(rc.stage as STAGE))
                .map(rc => rc.examBoard).includes(i.value)
        )
        // Restrict by existing user context selections
        .filter(i =>
            !isDefined(filter?.byUserContexts) ||
            !filter?.byUserContexts
                .filter(uc => !filter.byStages || filter.byStages.includes(uc.stage as STAGE))
                .map(uc => uc.examBoard).includes(i.value));
}

const _STAGE_ITEM_OPTIONS = siteSpecific([ /* best not to export - use getFiltered */
    {label: "Year 7&8", value: STAGE.YEAR_7_AND_8},
    {label: "Year 9", value: STAGE.YEAR_9},
    {label: "GCSE", value: STAGE.GCSE},
    {label: "A Level", value: STAGE.A_LEVEL},
    {label: "Further A", value: STAGE.FURTHER_A},
    {label: "University", value: STAGE.UNIVERSITY},
    {label: "All stages", value: STAGE.ALL},
], [
    {label: "All Stages (Default)", value: STAGE.ALL},
    {label: "11-14", value: STAGE.FOUNDATION},
    {label: "Core", value: STAGE.CORE},
    {label: "Advanced", value: STAGE.ADVANCED},
    {label: "Post-18", value: STAGE.POST_18},
    {label: "GCSE", value: STAGE.GCSE},
    {label: "A Level", value: STAGE.A_LEVEL},
    {label: "National 5", value: STAGE.SCOTLAND_NATIONAL_5},
    {label: "Higher", value: STAGE.SCOTLAND_HIGHER},
    {label: "Advanced Higher", value: STAGE.SCOTLAND_ADVANCED_HIGHER},
]);
interface StageFilterOptions {
    byUser?: Immutable<PotentialUser> | null;
    byUserContexts?: UserContext[];
    includeNullOptions?: boolean;
    hideFurtherA?: true;
    nullFirst?: boolean;
}
export function getFilteredStageOptions(filter?: StageFilterOptions) {
    return _STAGE_ITEM_OPTIONS
        // Restrict by includeNullOptions flag
        .filter(i => filter?.includeNullOptions || filter?.nullFirst || !STAGE_NULL_OPTIONS.includes(i.value))
        // Restrict by account settings
        .filter(i =>
            // skip if null or logged out user
            !isLoggedIn(filter?.byUser) ||
            // user has a null option selected
            filter?.byUser.registeredContexts?.some(rc => STAGE_NULL_OPTIONS.includes(rc.stage as STAGE)) ||
            // stage is one of registered context selections
            filter?.byUser.registeredContexts?.map(rc => rc.stage).includes(i.value)
        )
        // Hide further a option for physics
        .filter(i => !filter?.hideFurtherA || i.value !== STAGE.FURTHER_A)
        // Restrict by user contexts
        .filter(i =>
            !filter?.byUserContexts ||
            // if options at stage are exhausted don't offer it
            // - physics
            (isPhy && !filter.byUserContexts.map(uc => uc.stage).includes(i.value)) ||
            // - computer science
            (isAda && !(
                // stage already has a null option selected
                filter.byUserContexts.some(uc => uc.stage === i.value && EXAM_BOARD_NULL_OPTIONS.includes(uc.examBoard as EXAM_BOARD)) ||
                // every exam board has been recorded for the stage
                getFilteredExamBoardOptions({byUser: filter.byUser, byStages: [i.value], byUserContexts: filter.byUserContexts}).length === 0
            ))
        ).sort((a, b) => filter?.nullFirst ? (-STAGE_NULL_OPTIONS.includes(a.value) + -STAGE_NULL_OPTIONS.includes(b.value)) : 0);
}

function produceAudienceViewingCombinations(audience: AudienceContext): AudienceView[] {
    const keys: (keyof AudienceContext)[] = ["stage", "examBoard", "difficulty"];
    let audienceOptions: AudienceView[] = [];
    keys.forEach(key => {
        const values = audience[key];
        if (!values || values.length === 0) {return; /* early */}

        const nextIterationOfAudienceOptions: AudienceView[] = [];
        values.forEach((value: string) => {
            (audienceOptions.length ? audienceOptions : [{}]).forEach(option => {
                nextIterationOfAudienceOptions.push({...option, [key]: value});
            });
        });

        audienceOptions = nextIterationOfAudienceOptions;
    });
    return audienceOptions;
}

// For each member of audience, find all combinations of viewing contexts from the audience of the form:
//   {stage: ["a_level", "gcse"], examBoard: ["aqa", "ocr"], difficulty: ["practice_1"]}
// so that we have a list of the form: [
//   {stage: "a_level", examBoard: "aqa", difficulty: "practice_1"},
//   {stage: "a_level", examBoard: "ocr", difficulty: "practice_1"},
//   {stage: "gcse", examBoard: "aqa", difficulty: "practice_1"},
//   {stage: "gcse", examBoard: "ocr", difficulty: "practice_1"},
// ],
// then filter the list to the page context if given, or the registered user context if given otherwise
// (if no audiences are left after filtering, instead show the closest applicable audience).
// For tutors and above, their registered context is ignored (so they see all applicable contexts for an assignment) but the page context still applies.
export function determineAudienceViews(audience?: AudienceContext[], registeredContext?: readonly UserContext[], pageContext?: PageContextState, user?: Immutable<PotentialUser> | null): AudienceView[] {
    if (audience === undefined) {return [];}

    // Set all Ada audience contexts to the same difficulty level, if not already
    if (isAda) {
        const questionDifficulty = audience.find(audienceContext => audienceContext.difficulty != undefined)?.difficulty;
        audience = audience.map(audienceContext => { return {...audienceContext, difficulty: questionDifficulty}; });
    }

    const allViews: AudienceView[] = [];

    const pageStages = pageContext?.stage?.flatMap(stage => LEARNING_STAGE_TO_STAGES[stage]) ?? [];
    const registeredStages = isTutorOrAbove(user) ? [] : registeredContext?.map(context => context.stage).filter(isDefined) ?? [];

    // Create a list of all intended viewing context combinations from the audience
    audience.forEach(audienceContext => {
        allViews.push(...produceAudienceViewingCombinations(audienceContext));
    });

    const preferredStages = pageStages.length > 0 ? pageStages : registeredStages;
    let viewsFilteredByContext = preferredStages.length === 0 || preferredStages.includes(STAGE.ALL)
        ? allViews
        : allViews.filter(view => view.stage && preferredStages.includes(view.stage));

    // If there are no matches, fall back to the closest available stage
    if (viewsFilteredByContext.length === 0) {
        const preferredIndices = preferredStages.map(stage => stagesOrdered.indexOf(stage)).filter(index => index >= 0);
        const availableStages = [...new Set(allViews.map(view => view.stage).filter(isDefined))]
            .filter(stage => stagesOrdered.includes(stage));

        if (preferredIndices.length > 0 && availableStages.length > 0) {
            const distance = (stage: Stage) => Math.min(...preferredIndices.map(index => Math.abs(stagesOrdered.indexOf(stage) - index)));
            const closestStage = availableStages.sort((a, b) => distance(a) - distance(b))[0];
            viewsFilteredByContext = allViews.filter(view => view.stage === closestStage);
        }
    }

    const views = viewsFilteredByContext.length > 0 ? viewsFilteredByContext : allViews;
    return views.sort((a, b) =>
        comparatorFromOrderedValues(stagesOrdered)(a.stage, b.stage));
}

export const AUDIENCE_DISPLAY_FIELDS: (keyof AudienceView)[] = siteSpecific(
    ["stage", "difficulty"],
    ["stage"]
);

// Filter to only the first of each stage/difficulty combination (or just stage on Ada) e.g.
//   {stage: "a_level", examBoard: "aqa", difficulty: "challenge_1"},
//   {stage: "a_level", examBoard: "cie", difficulty: "challenge_1"}
//   {stage: "advanced", examBoard: "ada", difficulty: "challenge_1"}
// ->
//   {stage: "a_level", examBoard: "aqa", difficulty: "challenge_1"}
//   {stage: "advanced", examBoard: "ada", difficulty: "challenge_1"}
export function filterAudienceViewsByProperties(views: AudienceView[], properties: (keyof AudienceView)[]): AudienceView[] {
    const filteredViews: AudienceView[] = [];
    const viewed = new Set();
    views.forEach(v => {
        const displayedValue = properties.map(p => `${v[p]}`).join(" ");
        if (!viewed.has(displayedValue)) {
            filteredViews.push(v);
            viewed.add(displayedValue);
        }
    });
    return filteredViews;
}

export function isRelevantToPageContext(intendedAudience: ContentBaseDTO['audience'], pageContext: PageContextState) {
    return isFullyDefinedContext(pageContext) && !!intendedAudience?.some(audience => 
        audience.stage?.some(auStage => 
            pageContext.stage.some(pcStage => 
                LEARNING_STAGE_TO_STAGES[pcStage].includes(auStage as STAGE)
            )
        )
    );
}

export function isRelevantPageContextOrIntendedAudience(intendedAudience: ContentBaseDTO['audience'], userViewingContext: UserViewingContext, user: Immutable<PotentialUser> | null, pageContext: PageContextState) {
    // if the page context's stage was inferred from the registered context, and the viewing context has since been overridden, the viewing context takes priority.
    const isPageContextStageOverridden = pageContext?.explanation?.stage === CONTEXT_SOURCE.REGISTERED
        && userViewingContext.explanation.stage !== CONTEXT_SOURCE.REGISTERED;

    // if we are in a subject-stage-specific route, this is only relevant if there is some overlap between that route and the content object; we ignore the user entirely.
    if (isFullyDefinedContext(pageContext) && isSingleStageContext(pageContext) && !isPageContextStageOverridden) {
        return isRelevantToPageContext(intendedAudience, pageContext);
    }

    // otherwise, check the user context against the intended audience as normal
    return isIntendedAudience(intendedAudience, userViewingContext, user);
}

export function isIntendedAudience(intendedAudience: ContentBaseDTO['audience'], userViewingContext: UserViewingContext, user: Immutable<PotentialUser> | null): boolean {
    // If no audience is specified, we default to true
    if (!intendedAudience) {
        return true;
    }

    return intendedAudience.some(audienceClause => {
        // If stages are specified do we have any of them in our context
        if (audienceClause.stage) {
            const userStages = userViewingContext.contexts.map(c => c.stage);
            if (isPhy && userStages.includes(STAGE.A_LEVEL)) {
                userStages.push(STAGE.FURTHER_A);
            }
            const satisfiesStageCriteria = userStages.includes(STAGE.ALL) || userStages.some(s => s && audienceClause.stage?.includes(s));
            if (!satisfiesStageCriteria) {
                return false;
            }
        }

        // If exam boards are specified do we have any of them in our context
        if (audienceClause.examBoard) {
            const userExamBoards = userViewingContext.contexts.map(c => c.examBoard);
            const satisfiesExamBoardCriteria =
                userExamBoards.includes(EXAM_BOARD.ALL) || userExamBoards.some(b => b && audienceClause.examBoard?.includes(b));
            if (!satisfiesExamBoardCriteria) {
                return false;
            }
        }

        // If a role is specified do we have any of those roles or greater
        if (audienceClause.role) {
            const satisfiesRoleCriteria = audienceClause.role.some(role =>
                (role === "logged_in" && isLoggedIn(user)) ||
                (Object.keys(roleRequirements).includes(role.toUpperCase()) && roleRequirements[role.toUpperCase() as UserRole](user))
            );
            if (!satisfiesRoleCriteria) {
                return false;
            }
        }

        // Passed all requirements, this user is the intended audience
        return true;
    });
}

export function mergeDisplayOptions(source: ContentBaseDTO["display"], update: ContentBaseDTO["display"]): ContentBaseDTO["display"] {
    const srcCopy = {...source};
    if (update) {
        if (update.audience && update.audience.length > 0) {
            srcCopy.audience = update.audience;
        }
        if (update.nonAudience && update.nonAudience.length > 0) {
            srcCopy.nonAudience = update.nonAudience;
        }
    }
    return srcCopy;
}

export function audienceStyle(audienceString: string): string {
    const audienceStages = audienceString.split('\n').flatMap(line => line.split(', '));

    // Convert to css labels
    const stageLabels = audienceStages.map(
        stage => {switch (stage) {
            case stageLabelMap.core:
            case stageLabelMap.gcse:
            case stageLabelMap.scotland_national_5:
                return "stage-label-core";

            case stageLabelMap.advanced:
            case stageLabelMap.a_level:
            case stageLabelMap.scotland_advanced_higher:
                return "stage-label-advanced";

            case stageLabelMap.post_18:
            case stageLabelMap.scotland_higher:
                return "stage-label-higher";

            default:
                return "stage-label-all";
        }}
    );
    const uniqueLabels = audienceStages.length === 1
        ? new Set(stageLabels)
        // If multiple stages are present group into "advanced" and "core"
        : new Set(stageLabels.map(v => v === "stage-label-higher" ? "stage-label-advanced" : v));

    // If only one group exists use that colour, otherwise, use the mixed colour
    return uniqueLabels.size === 1 ? uniqueLabels.values().next().value as string : "stage-label-all";
}

export function stringifyAudience(audience: ContentBaseDTO["audience"], userViewingContext: UserViewingContext, intendedAudience: boolean): string {
    let stagesSet: Set<Stage>;
    if (!audience) {
        stagesSet = new Set<Stage>([STAGE.ALL]);
    } else {
        stagesSet = new Set<Stage>();
        audience.forEach(audienceRecord => audienceRecord.stage?.forEach(stage => stagesSet.add(stage)));
    }
    // order stages
    const audienceStages = Array.from(stagesSet).sort(comparatorFromOrderedValues(stagesOrdered));
    const isAllStages =  userViewingContext.contexts.some(c => c.stage === STAGE.ALL);
    const stagesFilteredByUserViewingContext = isAllStages ? audienceStages : audienceStages.filter(s => userViewingContext.contexts.some(c => c.stage == s));
    let stagesToView: Stage[];

    if (isAda) {
        // Ada currently (subject to change) want to show the stages as 3 groups:
        // - GCSE & A Level
        // - National 5 & Higher
        // - Advanced Higher
        // with intra-group separation by commas, inter-group separation by newlines

        const adaStages = [STAGE.CORE, STAGE.ADVANCED, STAGE.POST_18];
        const adaAudienceStages = audienceStages.filter(s => adaStages.includes(s as STAGE));

        stagesToView = hasDefaultPreferences(userViewingContext.contexts) || !intendedAudience
            ? adaAudienceStages
            : stagesFilteredByUserViewingContext.length > 0
                ? stagesFilteredByUserViewingContext
                // only show Ada exam board stages intentionally
                : audienceStages.filter(s => !adaStages.includes(s as STAGE));

        const result = stagesToView.reduce((acc, label) => {
            if ([STAGE.GCSE, STAGE.A_LEVEL].includes(label as STAGE)) {
                acc[0].push(label);
            } else if ([STAGE.SCOTLAND_NATIONAL_5, STAGE.SCOTLAND_HIGHER].includes(label as STAGE)) {
                acc[1].push(label);
            } else if ([STAGE.SCOTLAND_ADVANCED_HIGHER].includes(label as STAGE)) {
                acc[2].push(label);
            } else if (adaStages.includes(label as STAGE)) {
                acc[3].push(label);
            }
            return acc;
        }, [[], [], [], []] as Stage[][]);

        // FIXME: use result.findLastIndex when supported
        // const lastNonEmptyIndex = result.findLastIndex((labels) => labels.length > 0);
        const reversed = result.slice().reverse();
        const lastNonEmptyIndex = (result.length - 1) - reversed.findIndex(((labels) => labels.length > 0));

        return result.reduce((acc, labels, index) => {
            if (labels.length === 0) return acc;
            let labelStrings = labels.map((label) => stageLabelMap[label]).join(", ");
            // do not include a newline after the last group
            labelStrings += (index < lastNonEmptyIndex ? "\n" : "");
            return acc + labelStrings;
        }, "");
    }

    // if you are one of the options - only show that option
    stagesToView = stagesFilteredByUserViewingContext.length > 0 ? stagesFilteredByUserViewingContext : audienceStages;
    return stagesToView.map(stage => stageLabelMap[stage]).join(" & ");
}

export function makeIntendedAudienceComparator(user: Immutable<PotentialUser> | null, userViewingContext: UserViewingContext) {
    // Make "relevant" sections appear first
    return function intendedAudienceComparator(sectionA: {audience?: ContentBaseDTO['audience']}, sectionB: {audience?: ContentBaseDTO['audience']}) {
        const isAudienceA = isIntendedAudience(sectionA.audience, userViewingContext, user);
        const isAudienceB = isIntendedAudience(sectionB.audience, userViewingContext, user);
        return isAudienceA === isAudienceB ? 0 : isAudienceB ? 1 : -1;
    };
}
