import React, {useContext} from "react";
import {IsaacContentValueOrChildren} from "./IsaacContentValueOrChildren";
import {ChoiceDTO, QuestionDTO} from "../../../IsaacApiTypes";
import {GameboardContext, IsaacQuestionProps} from "../../../IsaacAppTypes";
import {submitCurrentAttempt, useCurrentQuestionAttempt} from "../../services";
import {selectors, useAppDispatch, useAppSelector} from "../../state";
import {StyledCheckbox} from "../elements/inputs/StyledCheckbox";

// "I have completed this section" where ticking the checkbox submits it straight away 
const IsaacCompletionQuestion = ({doc, questionId, readonly, validationResponse}: IsaacQuestionProps<QuestionDTO>) => {
    const dispatch = useAppDispatch();
    const currentGameboard = useContext(GameboardContext);
    const currentUser = useAppSelector(selectors.user.orNull);
    const { questionPart } = useCurrentQuestionAttempt(questionId);
    const correct = validationResponse?.correct || false;

    const submitCompletion = () => {
        const completed: ChoiceDTO = {type: "choice"};
        void submitCurrentAttempt({...questionPart, currentAttempt: completed}, questionId, doc.type as string, currentGameboard, currentUser, dispatch);
    };

    return <div className="completion-question">
        <div className="question-content">
            <IsaacContentValueOrChildren value={doc.value} encoding={doc.encoding}>
                {doc.children}
            </IsaacContentValueOrChildren>
        </div>
        <StyledCheckbox
            id={`complete-${questionId}`}
            checked={correct}
            disabled={correct || questionPart?.loading || readonly}
            onChange={submitCompletion}
            label={<span>I have completed this section</span>}
            aria-describedby={correct ? undefined : `complete-hint-${questionId}`}
        />
        {!correct && <p id={`complete-hint-${questionId}`} className="small text-muted mb-0 mt-1">Your next activity will unlock when this is checked.</p>}
    </div>;
};
export default IsaacCompletionQuestion;
