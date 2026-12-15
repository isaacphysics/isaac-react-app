import React, {useCallback} from "react";
import {Link, useParams} from "react-router-dom";
import {ShowLoading} from "../../handlers/ShowLoading";
import {getThemeFromTags, isDefined, useQuizAttemptFeedback} from "../../../services";
import {
    FullQuizInfo,
    myQuizzesCrumbs,
    QuizContentsComponent,
    QuizPagination,
    QuizProps
} from "../../elements/quiz/QuizContentsComponent";
import {IsaacQuizDTO, QuizAttemptDTO, RegisteredUserDTO} from "../../../../IsaacApiTypes";
import {Spacer} from "../../elements/Spacer";
import {TitleAndBreadcrumb} from "../../elements/TitleAndBreadcrumb";
import {Alert, Button, Container} from "reactstrap";
import { useTranslation } from "react-i18next";
import { assignmentProgressCrumbs } from "../assignment_progress/AssignmentProgressGroup";

function QuizAttemptFeedbackFooter(props: QuizProps & FullQuizInfo) {
    const { t } = useTranslation();
    const {page, studentUser, quizContents: {pageLink}} = props;
    let controls;
    let prequel = null;
    if (!isDefined(page)) {
        prequel = <p className="mt-3">Click on a section title or click &lsquo;Next&rsquo; to look at {isDefined(studentUser) ? "their" : "your"} detailed feedback.</p>;
        controls = <>
            <Spacer/>
            <Button tag={Link} to={pageLink(1)}>{t("common:button.next")}</Button>
        </>;
    } else {
        controls = <QuizPagination {...props} page={page} finalLabel={t("teaching:tests.feedback.footer.finalLabel")} />;
    }

    return <>
        {prequel}
        <div className="d-flex pt-2 my-2 align-items-center mt-4 pt-2 border-top">
            {controls}
        </div>
    </>;
}

// TODO: Make this more specific to feedback mode.
const pageHelp = <span>
    See the feedback for this test attempt.
</span>;

export const QuizAttemptFeedback = ({user}: {user: RegisteredUserDTO}) => {
    const { t } = useTranslation();
    const {quizAttemptId, page, studentId, quizAssignmentId} = useParams<{quizAttemptId?: string; page?: string; studentId?: string; quizAssignmentId?: string;}>();
    const numericStudentId = studentId ? parseInt(studentId, 10) : undefined;
    const numericQuizAssignmentId = quizAssignmentId ? parseInt(quizAssignmentId, 10) : undefined;
    const numericQuizAttemptId = quizAttemptId ? parseInt(quizAttemptId, 10) : undefined;
    const {attempt, studentUser, questions, sections, error} = useQuizAttemptFeedback(numericQuizAttemptId, numericQuizAssignmentId, numericStudentId);
    const viewingStudentAttempt = isDefined(studentId) && isDefined(quizAssignmentId);

    const pageNumber = isDefined(page) ? parseInt(page, 10) : undefined;

    const pageLink = useCallback((page?: number) => {
        const pagePath = isDefined(page) ? `/page/${page}` : "";
        if (isDefined(studentId) && isDefined(quizAssignmentId)) {
            return `/test/attempt/feedback/${quizAssignmentId}/${studentId}` + pagePath;
        } else {
            return `/test/attempt/${quizAttemptId}/feedback` + pagePath;
        }
    }, [quizAttemptId, quizAssignmentId, studentId]);

    const subProps: QuizProps & FullQuizInfo = {
        user,
        pageHelp,
        studentUser,
        quizAssignmentId,
        page: pageNumber,   
        quiz: attempt?.quiz as IsaacQuizDTO,
        attempt: attempt as QuizAttemptDTO,
        quizContents: {
            questions, 
            sections, 
            pageLink,
        },
    };

    return <Container className="mb-7" data-bs-theme={getThemeFromTags(attempt?.quiz?.tags)}>
        <ShowLoading until={attempt || error}>
            {isDefined(attempt) && <QuizContentsComponent {...subProps}>
                {attempt.feedbackMode === 'DETAILED_FEEDBACK' && <QuizAttemptFeedbackFooter {...subProps} />}
            </QuizContentsComponent>}
            {isDefined(error) && <>
                <TitleAndBreadcrumb currentPageTitle={t("teaching:tests.feedback.title")} intermediateCrumbs={viewingStudentAttempt ? assignmentProgressCrumbs : myQuizzesCrumbs} icon={{type: "icon", icon: "icon-error"}} />
                <Alert color="warning" className="mt-4">
                    <div className="alert-heading h4">{t("teaching:tests.feedback.error.heading")}</div>
                    <p>{error}</p>
                </Alert>
            </>}
        </ShowLoading>
    </Container>;
};
