import React, {Suspense, useContext, useEffect, useRef, useState} from "react";
import {
    deregisterQuestions,
    registerQuestions,
    selectors,
    useAppDispatch,
    useAppSelector,
    useCanAttemptQuestionTypeQuery
} from "../../state";
import {IsaacContent} from "./IsaacContent";
import * as ApiTypes from "../../../IsaacApiTypes";
import {ContentDTO} from "../../../IsaacApiTypes";
import {
    determineFastTrackPrimaryAction,
    determineFastTrackSecondaryAction,
    fastTrackProgressEnabledBoards,
    isAda,
    isDefined,
    isPhy,
    QUESTION_TYPES,
    RESTRICTED_QUESTION_TYPES,
    selectQuestionPart,
    siteSpecific,
    submitCurrentAttempt,
    useFastTrackInformation} from "../../services";
import {DateString, TIME_ONLY} from "../elements/DateString";
import {AccordionSectionContext, ConfidenceContext, GameboardContext, InlineQuestionDTO, InlineContext} from "../../../IsaacAppTypes";
import {IsaacHints} from "./IsaacHints";
import {ConfidenceQuestions, useConfidenceQuestionsValues} from "../elements/inputs/ConfidenceQuestions";
import {Loading} from "../handlers/IsaacSpinner";
import classNames from "classnames";
import { submitInlineRegion, useInlineRegionPart } from "./IsaacInlineRegion";
import LLMFreeTextQuestionFeedbackView from "../elements/LLMFreeTextQuestionFeedbackView";
import { skipToken } from "@reduxjs/toolkit/query";
import { Alert, Button, Form} from "reactstrap";
import { useLocation } from "react-router";
import { Trans, useTranslation } from "react-i18next";
import { TransAnchor } from "../elements/TransAnchor";

function useCanAttemptQuestionType(questionType?: string): ReturnType<typeof useCanAttemptQuestionTypeQuery> {
    // We skip the check with the API if the question type is not a restricted question type
    const canAttemptRestrictedQuestionType =
        useCanAttemptQuestionTypeQuery(questionType && RESTRICTED_QUESTION_TYPES.includes(questionType) ? questionType : skipToken);
    // non-restricted question types are always allowed
    if (questionType && !RESTRICTED_QUESTION_TYPES.includes(questionType)) {
        return { ...canAttemptRestrictedQuestionType, isSuccess: true };
    } else {
        return canAttemptRestrictedQuestionType;
    }
}

interface FastTrackSubmissionButtonsProps {
    fastTrackPrimaryAction?: React.InputHTMLAttributes<HTMLInputElement> | null;
    fastTrackSecondaryAction?: React.InputHTMLAttributes<HTMLInputElement> | null;
}

const FastTrackSubmissionButtons = ({fastTrackPrimaryAction, fastTrackSecondaryAction}: FastTrackSubmissionButtonsProps) => {
    return <>
        {fastTrackSecondaryAction && <div
            className={classNames("m-auto pb-1 w-100 w-sm-100 w-md-50 w-lg-50", {"pe-sm-2 pe-lg-3 pb-3": fastTrackPrimaryAction})}>
            <input {...fastTrackSecondaryAction} className="h-100 btn btn-keyline w-100"/>
        </div>}
        {fastTrackPrimaryAction && <div
            className={classNames("m-auto w-100 w-sm-100 w-md-50 w-lg-50", siteSpecific("pb-3", "pb-1"), {"ps-sm-2 ps-lg-3": fastTrackSecondaryAction})}>
            <input {...fastTrackPrimaryAction} className="h-100 btn btn-solid w-100"/>
        </div>}
    </>;
};

export const IsaacQuestion = ({doc}: {doc: ApiTypes.QuestionDTO}) => {
    const { t } = useTranslation();
    const dispatch = useAppDispatch();
    const location = useLocation();
    const accordion = useContext(AccordionSectionContext);
    const currentGameboard = useContext(GameboardContext);
    const inlineContext = useContext(InlineContext);
    const pageQuestions = useAppSelector(selectors.questions.getQuestions);
    const currentUser = useAppSelector(selectors.user.orNull);
    const inlinePart = useInlineRegionPart(pageQuestions);
    const questionPart = (doc.type === "isaacInlineRegion") ? inlinePart : selectQuestionPart(pageQuestions, doc.id);
    const canAttemptQuestionType = useCanAttemptQuestionType(doc.type);
    const currentAttempt = questionPart?.currentAttempt;
    const validationResponse = questionPart?.validationResponse;
    const validationResponseTags = validationResponse?.explanation?.tags;
    const correct = validationResponse?.correct || false;
    const locked = questionPart?.locked;
    const hasValue = (currentAttempt?.type === "quantity") ? (currentAttempt.value != null && currentAttempt.value != "") : true;
    const canSubmit = hasValue && canAttemptQuestionType.isSuccess && questionPart?.canSubmit && !locked || false;
    const sigFigsError = isPhy && validationResponseTags?.includes("sig_figs");
    const tooManySigFigsError = sigFigsError && validationResponseTags?.includes("sig_figs_too_many");
    const tooFewSigFigsError = sigFigsError && validationResponseTags?.includes("sig_figs_too_few");
    const invalidFormatError = validationResponseTags?.includes("unrecognised_format");
    const invalidFormatErrorStdForm = validationResponseTags?.includes("invalid_std_form");
    const fastTrackInfo = useFastTrackInformation(doc, location, canSubmit, correct);
    const feedbackRef = useRef<HTMLDivElement>(null);
    const [hasSubmitted, setHasSubmitted] = useState<boolean>(false);
    const hidingAttempts = useAppSelector(selectors.user.preferences)?.DISPLAY_SETTING?.HIDE_QUESTION_ATTEMPTS ?? false;

    const {confidenceState, setConfidenceState, validationPending, setValidationPending, confidenceDisabled, recordConfidence, showQuestionFeedback} = useConfidenceQuestionsValues(
        currentGameboard?.tags?.includes("CONFIDENCE_RESEARCH_BOARD"),
        "question",
        undefined,
        currentAttempt,
        canSubmit,
        correct,
        !!locked
    );

    const tooManySigFigsFeedback = <p className="fs-5">
        <Trans
            i18nKey="sci:questions.validation.tooManySigFigs"
            components={{
                b: <b />,
                strong: <strong />,
                sigFigsLink: <TransAnchor target='_blank' href='/solving_problems#acc_solving_problems_sig_figs' />,
            }}
        />
    </p>;

    const tooFewSigFigsFeedback = <p className="fs-5">
        <Trans
            i18nKey="sci:questions.validation.tooFewSigFigs"
            components={{
                b: <b />,
                strong: <strong />,
                sigFigsLink: <TransAnchor target='_blank' href='/solving_problems#acc_solving_problems_sig_figs' />,
            }}
        />
    </p>;

    const invalidFormatFeeback = <p>
        {t("questions:questions.validation.invalidFormat")}<br/>
        {invalidFormatErrorStdForm && <><Trans
            i18nKey="questions:questions.validation.stdFormSyntax"
            components={{
                caretCode: <code />,
                doubleAsteriskCode: <code />,
            }}
        /><br/></>}
        {isPhy && <><Trans
            i18nKey="sci:questions.validation.numericGuide"
            components={{
                numericGuideLink: <TransAnchor target="_blank" href="/solving_problems#units" />,
            }}
        /></>}
    </p>;

    // Register Question Part in Redux
    useEffect(() => {
        if (doc.type === "isaacInlineRegion") {
            // register the inline questions inside this region (but not the region itself).
            // note that this must happen after the inline entry spans have been created, and on soft link navigation this is not guaranteed by the
            // portals rendering order; as such, this hook is also dependent on inlineContext.initialised, which updates strictly after span creation.
            const inlineQuestions = (doc as ApiTypes.IsaacInlineRegionDTO).inlineQuestions ?? [];
            dispatch(registerQuestions(inlineQuestions, accordion.clientId));
            return () => dispatch(deregisterQuestions(inlineQuestions.map(q => q.id as string)));
        }
        dispatch(registerQuestions([doc], accordion.clientId));
        return () => dispatch(deregisterQuestions([doc.id as string]));
    // eslint-disable-next-line @eslint-react/exhaustive-deps
    }, [dispatch, doc.id, inlineContext?.initialised]);

    // Focus on the feedback banner after submission
    useEffect(() => {
        if (hasSubmitted && !isInlineQuestion) {
            feedbackRef.current?.focus();
        }
    // eslint-disable-next-line @eslint-react/exhaustive-deps
    }, [validationResponse]);

    // Select QuestionComponent from the question part's document type (or default)
    const QuestionComponent = QUESTION_TYPES[doc?.type ?? "default"];

    // FastTrack buttons should only show up if on a FastTrack-enabled board
    const isFastTrack = fastTrackInfo.isFastTrackPage && currentGameboard?.id && fastTrackProgressEnabledBoards.includes(currentGameboard.id);

    // Free text question
    const isLLMFreeTextQuestion = doc.type === "isaacLLMFreeTextQuestion";
    const [sentFeedback, setSentFeedback] = useState(false);
    const awaitingFeedback = isLLMFreeTextQuestion && hasSubmitted && validationResponse && !sentFeedback;

    // Completion question - single checkbox
    const isCompletionQuestion = doc.type === "isaacCompletionQuestion";
    if (isCompletionQuestion) {
        return <div className="accordion-completion-control no-print mt-4 pt-3">
            <Suspense fallback={<Loading/>}>
                <QuestionComponent questionId={doc.id as string} doc={doc} validationResponse={validationResponse} />
            </Suspense>
        </div>;
    }

    // Inline questions
    const isInlineQuestion = doc.type === "isaacInlineRegion" && inlineContext;

    const numInlineQuestions = isInlineQuestion ? Object.values(inlineContext?.elementToQuestionMap ?? {}).length : undefined;
    const numCorrectInlineQuestions = (isInlineQuestion && validationResponse) ? (questionPart as InlineQuestionDTO).validationResponse?.partsCorrect : undefined;
    const showInlineAttemptStatus = !isInlineQuestion || !inlineContext?.isModifiedSinceLastSubmission;

    const almost = !correct && (
        (numCorrectInlineQuestions && numCorrectInlineQuestions > 0) ||                                       // inline
        (doc.type === "isaacClozeQuestion" && [true, false].every(
            b => (validationResponse as ApiTypes.ItemValidationResponseDTO)?.itemsCorrect?.includes(b))       // cloze (detailedFeedback only)
        ) ||
        (doc.type === "isaacDndQuestion" &&
            Object.values((validationResponse as ApiTypes.DndValidationResponseDTO)?.dropZonesCorrect || {})  // dnd (detailedFeedback only)
                .includes(true))                                                                                               
    );

    // Determine Action Buttons
    const isLongRunningQuestionType = isLLMFreeTextQuestion;
    const submitButtonLabel = isLongRunningQuestionType && questionPart?.loading ? t("questions:questions.submit.marking") : t("questions:questions.submit.check");
    const fastTrackPrimaryAction = isFastTrack ? determineFastTrackPrimaryAction(fastTrackInfo) : null;
    const fastTrackSecondaryAction = isFastTrack ? determineFastTrackSecondaryAction(fastTrackInfo) : null;

    const validationFeedback = invalidFormatError ? invalidFormatFeeback : tooManySigFigsError ? tooManySigFigsFeedback : tooFewSigFigsError ? tooFewSigFigsFeedback :
        <IsaacContent doc={validationResponse?.explanation as ContentDTO}/>;

    const possibleLLMFreeTextQuestionFeedbackView = isLLMFreeTextQuestion && showQuestionFeedback && validationResponse && showInlineAttemptStatus && !canSubmit ?
        <LLMFreeTextQuestionFeedbackView maxMarks={(doc as ApiTypes.IsaacLLMFreeTextQuestionDTO).maxMarks ?? 0} {...{validationResponse, hasSubmitted, sentFeedback, setSentFeedback}} /> :
        null;

    return <ConfidenceContext.Provider value={{recordConfidence}}>
        <Form onSubmit={(event) => {
            if (event) {event.preventDefault();}
            if (isInlineQuestion) {
                void submitInlineRegion(inlineContext, currentGameboard, currentUser, pageQuestions, dispatch, hidingAttempts);
            } else {
                void submitCurrentAttempt(questionPart, doc.id as string, doc.type as string, currentGameboard, currentUser, dispatch);
            }
            setHasSubmitted(true);
            setSentFeedback(false);
        }}>
            <div className={
                classNames(
                    "question-component",
                    doc.type,
                    {"p-md-7": isAda}
                )}>

                <Suspense fallback={<Loading/>}>
                    <QuestionComponent questionId={doc.id as string} doc={doc} validationResponse={validationResponse} readonly={awaitingFeedback} />
                </Suspense>

                {isAda &&
                    <div className="mt-4">
                        <hr className="border-silver-grey" />
                    </div>
                }

                {/* CS Hints */}
                {isAda && <IsaacHints questionPartId={doc.id as string} hints={doc.hints} style="modal" 
                    includePreamble={!validationResponse || !correct || canSubmit}
                />}

                {/* Validation Response */}
                {showQuestionFeedback && validationResponse && showInlineAttemptStatus && !canSubmit && !isLLMFreeTextQuestion && <div
                    className={`validation-response-panel p-3 mt-3 ${correct ? "correct" : almost ? "almost" : ""}`}
                >
                    <div className={classNames("pb-1", siteSpecific("response-heading", "h1"))} tabIndex={-1} ref={feedbackRef}>
                        {correct ? t("questions:questions.feedback.correct") :
                            tooManySigFigsError ? t("sci:questions.feedback.tooManySigFigs") :
                                tooFewSigFigsError ? t("sci:questions.feedback.tooFewSigFigs") :
                                    almost ? t("questions:questions.feedback.partlyCorrect") :
                                        t("common:status.incorrect")
                        }
                    </div>
                    {validationResponse.explanation && <div className="mb-2">
                        {isInlineQuestion && numInlineQuestions && numInlineQuestions > 1 && isDefined(inlineContext?.feedbackIndex) ? <>
                            <span>{t("questions:questions.inlineFeedback.selectBox")}</span>
                            <div className={`feedback-panel-${almost ? "light" : "dark"}`} role="note">
                                <div className={`w-100 mt-2 p-2 d-flex gap-2 feedback-panel-header justify-content-around`}>
                                    <Button color="transparent" aria-label={t("questions:questions.inlineFeedback.previousPart")} onClick={() => {
                                        inlineContext.setFeedbackIndex(((inlineContext?.feedbackIndex as number - 1) + numInlineQuestions) % numInlineQuestions);
                                    }}>
                                        ◀
                                    </Button>
                                    <div className="text-nowrap align-self-center" aria-live="polite">
                                        {t("questions:questions.inlineFeedback.boxCounter", { boxIndex: inlineContext.feedbackIndex as number + 1, boxCount: numInlineQuestions })}
                                    </div>
                                    <Button color="transparent" aria-label={t("questions:questions.inlineFeedback.nextPart")} onClick={() => {
                                        inlineContext.setFeedbackIndex((inlineContext?.feedbackIndex as number + 1) % numInlineQuestions);
                                    }}>
                                        ▶
                                    </Button>
                                </div>
                                <div className="feedback-panel-content p-3">
                                    {validationFeedback}
                                </div>
                            </div>
                        </> : validationFeedback}
                    </div>}
                </div>}

                {/* Lock */}
                {locked && <Alert color="danger" className={"no-print"}>
                    This question is locked until at least {<DateString formatter={TIME_ONLY}>{locked}</DateString>} to prevent repeated guessing.
                </Alert>}

                {/* Action Buttons */}
                {recordConfidence
                    ? <ConfidenceQuestions state={confidenceState} setState={setConfidenceState}
                        validationPending={validationPending} setValidationPending={setValidationPending}
                        disableInitialState={confidenceDisabled}
                        identifier={doc.id} type={"question"}
                        validationResponse={validationResponse}
                    />
                    : (!correct || canSubmit || (isFastTrack && (fastTrackPrimaryAction || fastTrackSecondaryAction))) && !locked &&
                        <div className={classNames("submission-buttons d-flex align-items-stretch flex-column-reverse flex-sm-row flex-lg-row")}>
                            {isFastTrack 
                                ? <FastTrackSubmissionButtons fastTrackPrimaryAction={fastTrackPrimaryAction} fastTrackSecondaryAction={fastTrackSecondaryAction} />
                                : <Button disabled={!canSubmit || awaitingFeedback} className="mx-auto w-100 w-sm-100 w-md-50 w-lg-50" type="submit">{submitButtonLabel}</Button>
                            }
                        </div>
                }
            </div>
            {/* Physics Hints and LLM free-text response */}
            {isPhy && <IsaacHints questionPartId={doc.id as string} hints={doc.hints} style="tabbed"/>}
            {isPhy && possibleLLMFreeTextQuestionFeedbackView}
        </Form>

        {/* Ada LLM free-text question validation response */}
        {isAda && possibleLLMFreeTextQuestionFeedbackView}
    </ConfidenceContext.Provider>;
};
