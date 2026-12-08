import {
    CONTEXT_SOURCE,
    calculateNewUserContext,
    determineAudienceViews,
    EXAM_BOARD,
    GameboardAndPathInfo,
    getFilteredStageOptions,
    isPhy,
    STAGE,
    hasDefaultPreferences,
    isRelevantPageContextOrIntendedAudience,
    LearningStage
} from "../../app/services";
import {UserContext, Stage, ExamBoard} from "../../IsaacApiTypes";
import {LoggedInUser, PageContextState} from "../../IsaacAppTypes";


describe("User context derivation", () => {
    it("fixes the stage to a stage override from the page context, even with a transient context", () => {
        // Act
        const result = calculateNewUserContext({stage: STAGE.GCSE}, [{stage: STAGE.A_LEVEL}], undefined, STAGE.UNIVERSITY, CONTEXT_SOURCE.PAGE_CONTEXT);

        // Assert
        expect(result.contexts.map(c => c.stage)).toEqual([STAGE.UNIVERSITY]);
        expect(result.isFixedContext).toBe(true);
        expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.PAGE_CONTEXT);
    });

    it("uses a stage override from the registered context without fixing it", () => {
        // Act
        const result = calculateNewUserContext({}, [{stage: STAGE.A_LEVEL}], undefined, STAGE.A_LEVEL, CONTEXT_SOURCE.REGISTERED);

        // Assert
        expect(result.contexts.map(c => c.stage)).toEqual([STAGE.A_LEVEL]);
        expect(result.isFixedContext).toBe(false);
        expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.REGISTERED);
    });

    it("prioritises the transient context over a stage override from the registered context", () => {
        // Act
        const result = calculateNewUserContext({stage: STAGE.GCSE}, [{stage: STAGE.A_LEVEL}], undefined, STAGE.A_LEVEL, CONTEXT_SOURCE.REGISTERED);

        // Assert
        expect(result.contexts.map(c => c.stage)).toEqual([STAGE.GCSE]);
        expect(result.isFixedContext).toBe(false);
        expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.TRANSIENT);
    });

    if (isPhy){
        it("ignores exam board settings on Isaac", () => {
            // Arrange
            const transient: UserContext = {examBoard: EXAM_BOARD.AQA, stage: STAGE.GCSE};
            const registered: UserContext[] = [{examBoard: EXAM_BOARD.AQA, stage: STAGE.GCSE}];

            // Act
            const result = calculateNewUserContext(transient, registered, undefined);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.GCSE]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.TRANSIENT);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.ALL]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.NOT_IMPLEMENTED);
        });
    }
    if (isPhy){
        it("uses correct defaults on Isaac", () => {
            // Act
            const result = calculateNewUserContext({}, undefined, undefined);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.ALL]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.DEFAULT);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.ALL]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.NOT_IMPLEMENTED);

            // on Physics, hasDefaultPreferences is never true
            expect(hasDefaultPreferences(result.contexts)).toEqual(false);
        });
    } else {
        it("uses correct defaults on Ada", () => {
            // Act
            const result = calculateNewUserContext({}, undefined, undefined);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.ALL]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.DEFAULT);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.ADA]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.DEFAULT);

            expect(hasDefaultPreferences(result.contexts)).toEqual(true);
        });
    }

    if (isPhy){
        it("prefers registered context over defaults on Isaac", () => {
            // Arrange
            const registered: UserContext[] = [{stage: STAGE.A_LEVEL}];

            // Act
            const result = calculateNewUserContext({}, registered, undefined);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.A_LEVEL]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.REGISTERED);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.ALL]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.NOT_IMPLEMENTED);
        });
    } else {
        it("prefers registered context over defaults on Ada", () => {
            // Arrange
            const registered: UserContext[] = [{examBoard: EXAM_BOARD.CIE, stage: STAGE.A_LEVEL}];

            // Act
            const result = calculateNewUserContext({}, registered, undefined);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.A_LEVEL]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.REGISTERED);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.CIE]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.REGISTERED);
        });
    }

    if (isPhy){
        it("prefers transient context over registered context on Isaac", () => {
            // Arrange
            const registered: UserContext[] = [{stage: STAGE.A_LEVEL}];
            const transient: UserContext = {stage: STAGE.GCSE};

            // Act
            const result = calculateNewUserContext(transient, registered, undefined);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.GCSE]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.TRANSIENT);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.ALL]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.NOT_IMPLEMENTED);

            expect(hasDefaultPreferences(result.contexts)).toEqual(false);
        });
    } else {
        it("prefers transient context over registered context on Ada", () => {
            // Arrange
            const registered: UserContext[] = [{examBoard: EXAM_BOARD.CIE, stage: STAGE.A_LEVEL}];
            const transient: UserContext = {examBoard: EXAM_BOARD.AQA, stage: STAGE.GCSE};

            // Act
            const result = calculateNewUserContext(transient, registered, undefined);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.GCSE]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.TRANSIENT);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.AQA]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.TRANSIENT);

            expect(hasDefaultPreferences(result.contexts)).toEqual(false);
        });
    }

    if (isPhy){
        it("prefers gameboard-derived context over transient context on Isaac", () => {
            // Arrange
            const registered: UserContext[] = [{stage: STAGE.A_LEVEL}];
            const transient: UserContext = {stage: STAGE.GCSE};
            const gameboardInfo: GameboardAndPathInfo = {
                boardIdFromDTO: "some-board-id",
                contentsFromDTO: [
                    {
                        id: "some-question-id",
                        audience: [
                            {
                                stage: [STAGE.FURTHER_A as Stage],
                                examBoard: [EXAM_BOARD.AQA as ExamBoard]
                            }
                        ]
                    }
                ],
                boardIdFromQueryParams: "some-board-id",
                questionIdFromPath: "some-question-id"
            };

            // Act
            const result = calculateNewUserContext(transient, registered, gameboardInfo);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.FURTHER_A]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.GAMEBOARD);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.ALL]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.NOT_IMPLEMENTED);
        });
    } else {
        it("prefers gameboard-derived context over transient context on Ada", () => {
            // Arrange
            const registered: UserContext[] = [{examBoard: EXAM_BOARD.CIE, stage: STAGE.A_LEVEL}];
            const transient: UserContext = {examBoard: EXAM_BOARD.AQA, stage: STAGE.GCSE};
            const gameboardInfo: GameboardAndPathInfo = {
                boardIdFromDTO: "some-board-id",
                contentsFromDTO: [
                    {
                        id: "some-question-id",
                        audience: [
                            {
                                stage: [STAGE.SCOTLAND_HIGHER as Stage],
                                examBoard: [EXAM_BOARD.SQA as ExamBoard]
                            }
                        ]
                    }
                ],
                boardIdFromQueryParams: "some-board-id",
                questionIdFromPath: "some-question-id"
            };

            // Act
            const result = calculateNewUserContext(transient, registered, gameboardInfo);

            // Assert
            expect(result.contexts.map(c => c.stage)).toEqual([STAGE.SCOTLAND_HIGHER]);
            expect(result.explanation.stage).toEqual(CONTEXT_SOURCE.GAMEBOARD);

            expect(result.contexts.map(c => c.examBoard)).toEqual([EXAM_BOARD.SQA]);
            expect(result.explanation.examBoard).toEqual(CONTEXT_SOURCE.GAMEBOARD);

            expect(hasDefaultPreferences(result.contexts)).toEqual(false);
        });
    }
});

describe("Get filtered stage", () => {
    it("does not include ALL as an option by default", () => {
        // Act
        const result = getFilteredStageOptions();

        // Assert
        expect(result.some((e) =>  {return e.value == STAGE.ALL;})).toBe(false);
    });

    it("includes ALL as an option when includeNullOptions option is true", () => {
        // Arrange
        const options = {includeNullOptions: true};

        // Act
        const result = getFilteredStageOptions(options);

        // Assert
        expect(result.some((e) =>  {return e.value == STAGE.ALL;})).toBe(true);
    });
});

describe("Audience stage selection", () => {
    const audience = [{stage: [STAGE.GCSE, STAGE.A_LEVEL]}];
    const registered = [{stage: STAGE.GCSE}, {stage: STAGE.A_LEVEL}];
    const page = {stage: [STAGE.UNIVERSITY as LearningStage]};

    it("uses a matching page stage even when the registered context differs", () => {
        const matchingPage = {stage: [STAGE.GCSE as LearningStage]};
        expect(determineAudienceViews(audience, [{stage: STAGE.A_LEVEL}], matchingPage)).toEqual([{stage: STAGE.GCSE}]);
    });

    it("uses every matching registered stage when the page stage is absent", () => {
        expect(determineAudienceViews(audience, registered)).toEqual(registered);
    });

    it("uses the closest stage to an unmatched page stage even when the registered stage matches", () => {
        expect(determineAudienceViews(audience, [{stage: STAGE.GCSE}], page)).toEqual([{stage: STAGE.A_LEVEL}]);
    });

    it("uses the closest stage to the registered stages when there is no exact match and no page stage", () => {
        const context = [{stage: isPhy ? STAGE.YEAR_9 : STAGE.SCOTLAND_NATIONAL_5}];
        expect(determineAudienceViews(audience, context)).toEqual([{stage: isPhy ? STAGE.GCSE : STAGE.A_LEVEL}]);
    });

    it("does not use the registered context when the user is a tutor or above", () => {
        const tutor: LoggedInUser = {loggedIn: true, role: "TUTOR"};
        const registered = [{stage: STAGE.GCSE}];
        const page = {stage: [STAGE.A_LEVEL as LearningStage]};
        expect(determineAudienceViews(audience, registered, page, tutor)).toEqual([{stage: STAGE.A_LEVEL}]);
    });
});

if (isPhy) {
    describe("Page context or intended audience relevance", () => {
        const audience = [{stage: [STAGE.GCSE]}];

        it("uses a single-stage page context over the viewing context", () => {
            const pageContext: PageContextState = {subject: "physics", stage: ["a_level"], explanation: {stage: CONTEXT_SOURCE.PAGE_CONTEXT}};
            const viewingContext = calculateNewUserContext({stage: STAGE.GCSE}, undefined, undefined);
            expect(isRelevantPageContextOrIntendedAudience(audience, viewingContext, null, pageContext)).toBe(false);
        });

        it("uses the viewing context when it overrides a page context stage inferred from the registered context", () => {
            const pageContext: PageContextState = {subject: "physics", stage: ["a_level"], explanation: {stage: CONTEXT_SOURCE.REGISTERED}};
            const viewingContext = calculateNewUserContext({stage: STAGE.GCSE}, [{stage: STAGE.A_LEVEL}], undefined, STAGE.A_LEVEL, CONTEXT_SOURCE.REGISTERED);
            expect(isRelevantPageContextOrIntendedAudience(audience, viewingContext, null, pageContext)).toBe(true);
        });
    });
}
