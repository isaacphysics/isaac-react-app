import {
    ContentDTO,
    DetailedQuizSummaryDTO,
    IsaacQuizDTO,
    IsaacQuizSectionDTO,
    QuestionDTO,
    QuizAttemptDTO,
    RegisteredUserDTO,
    UserSummaryDTO
} from "../../../../IsaacApiTypes";
import React, { ReactNode } from "react";
import {
    above,
    below,
    extractTeacherName,
    isAda,
    isDefined,
    isPhy,
    isTeacherOrAbove,
    QUIZ_VIEW_STUDENT_ANSWERS_RELEASE_TIMESTAMP,
    siteSpecific,
    useDeviceSize
} from "../../../services";
import {Spacer} from "../Spacer";
import {formatDate} from "../DateString";
import {Link, useLocation} from "react-router-dom";
import {QuizAttemptContext} from "../../../../IsaacAppTypes";
import {WithFigureNumbering} from "../WithFigureNumbering";
import {IsaacContent} from "../../content/IsaacContent";
import {Alert, Button, Col, Row} from "reactstrap";
import {TitleAndBreadcrumb} from "../TitleAndBreadcrumb";
import {closeActiveModal, openActiveModal, useAppDispatch} from "../../../state";
import {IsaacContentValueOrChildren} from "../../content/IsaacContentValueOrChildren";
import {EditContentButton} from "../EditContentButton";
import {Markup} from "../markup";
import classNames from "classnames";
import { MainContent, SidebarLayout } from "../layout/SidebarLayout";
import { QuizSidebar, QuizSidebarProps } from "../sidebar/QuizSidebar";
import { InaccessibleContentWarningAlert } from "../alerts/InaccessibleContentWarningAlert";
import { getAccessibilityTags, useAccessibilitySettings } from "../../../services/accessibility";
import { Trans, useTranslation } from "react-i18next";
import i18next from "i18next";
import { assignmentProgressCrumbs } from "../../pages/assignment_progress/AssignmentProgressGroup";

type QuizContents = {
    questions: QuestionDTO[];
    sections: { [id: string]: IsaacQuizSectionDTO };
    pageLink: (page?: number) => string;
};

export type FullQuizInfo = {
    quiz: IsaacQuizDTO;
    attempt: QuizAttemptDTO;
    quizContents: QuizContents;
};

export type QuizSummaryInfo = {
    quiz: DetailedQuizSummaryDTO;
}

export type QuizProps = {
    user: RegisteredUserDTO;
    pageHelp: React.ReactElement;
    studentUser?: UserSummaryDTO;
    quizAssignmentId?: string;
    preview?: boolean;
    page?: number;
    children?: ReactNode
} & (FullQuizInfo | QuizSummaryInfo);

const isFullQuizProps = (props: QuizProps): props is QuizProps & FullQuizInfo => {
    return isDefined((props as QuizProps & FullQuizInfo).attempt);
};


function inSection(section: IsaacQuizSectionDTO, questions: QuestionDTO[]) {
    return questions.filter(q => q.id?.startsWith(section.id as string + "|"));
}

function QuizDetails({quizContents: {sections, questions, pageLink}, attempt}: FullQuizInfo) {
    const { t } = useTranslation();
    if (isDefined(attempt.completedDate)) {
        return attempt.feedbackMode === "NONE" ?
            <div className="h4">{t("common:status.noFeedback")}</div>
            : attempt.feedbackMode === "OVERALL_MARK" ?
                <div className="h4">{t("teaching:tests.details.overallMark", { correct: attempt.quiz?.individualFeedback?.overallMark?.correct, total: attempt.quiz?.total })}</div>
                :
                <table className="quiz-marks-table">
                    <tbody>
                        <tr>
                            <th>{t("teaching:tests.details.overallMarkLabel")}</th>
                            <td>{attempt.quiz?.individualFeedback?.overallMark?.correct} / {attempt.quiz?.total}</td>
                        </tr>
                        <tr>
                            <th colSpan={2}>{t("teaching:tests.details.sectionBreakdown")}</th>
                        </tr>
                        {Object.keys(sections).map((k, index) => {
                            const section = sections[k];
                            return <tr key={k}>
                                {attempt.feedbackMode === 'DETAILED_FEEDBACK' ?
                                    <td><Link to={pageLink(index + 1)}>{section.title}</Link></td> :
                                    <td>{section.title}</td>
                                }
                                <td>
                                    {attempt.quiz?.individualFeedback?.sectionMarks?.[section.id as string]?.correct}
                                    {" / "}
                                    {attempt.quiz?.sectionTotals?.[section.id as string]}
                                </td>
                            </tr>;
                        })}
                    </tbody>
                </table>;
    } else {
        const anyStarted = questions.some(q => q.bestAttempt !== undefined);
        return <div data-testid="quiz-sections">
            <h2 className="h4">Test section(s)</h2>
            <ul>
                {Object.keys(sections).map((k, index) => {
                    const section = sections[k];
                    const questionsInSection = inSection(section, questions);
                    const answerCount = questionsInSection.filter(q => q.bestAttempt !== undefined).length;
                    const completed = questionsInSection.length === answerCount;
                    return <li key={k}>
                        <Link to={pageLink(index + 1)}>{section.title}</Link>
                        {" "}
                        <small className="text-muted">{completed ? t("common:status.completed") : anyStarted ? `${answerCount} / ${questionsInSection.length}` : ""}</small>
                    </li>;
                })}
            </ul>
        </div>;
    }
}

function QuizHeader(quizProps: QuizProps) {
    const { t } = useTranslation();

    if (!isFullQuizProps(quizProps) && !quizProps.preview) {
        return <p data-testid="quiz-action">{t("teaching:tests.header.freeAttempt")}</p>;
    }

    const {quiz, preview, attempt} = quizProps as QuizProps & FullQuizInfo;

    if (preview) {
        return <>
            <EditContentButton doc={quiz} />
            <div data-testid="quiz-action">
                <p>{t("teaching:tests.header.preview")}</p>
            </div>
        </>;
    } else if (isDefined(attempt.quizAssignment)) {
        const assignment = attempt.quizAssignment;
        return <>
            <p className="d-flex">
                <span>
                    {t("teaching:tests.header.setBy", { teacherName: extractTeacherName(assignment.assignerSummary ?? null) })}
                    {isDefined(attempt.completedDate) && <><br />{t("teaching:tests.header.completedDate", { date: formatDate(attempt.completedDate) })}</>}
                </span>
                {isDefined(assignment.dueDate) && <><Spacer/>{isDefined(attempt.completedDate) ? t("teaching:tests.header.wasDue") : t("common:label.due")}&nbsp;{formatDate(assignment.dueDate)}</>}
            </p>
            {assignment?.creationDate && assignment?.creationDate.valueOf() > QUIZ_VIEW_STUDENT_ANSWERS_RELEASE_TIMESTAMP && !isDefined(attempt.completedDate) && <Alert color={siteSpecific("info", "warning")}>
                {siteSpecific(<>
                    Please be aware that for tests your answer to each question <b>will be visible to your teacher(s) after
                        you submit your test</b> so that they can provide further feedback and support if they wish to do so.
                    <br />
                    Assignments are different. We do not share with your teachers any of your entered answers or the
                    number of your attempts to questions in assignments.
                </>, <>
                    Please be aware that your answer to each test question will be visible to your teacher(s) after you submit your test.
                    This is to allow them to provide further feedback and support.
                </>)}
            </Alert>}
        </>;
    } else {
        return <p data-testid="quiz-action">You {attempt.completedDate ? "freely attempted" : "are freely attempting"} this test.</p>;
    }
}

function QuizRubric({rubric}: {rubric?: ContentDTO}) {
    const renderRubric = (rubric?.children || []).length > 0;
    return rubric && renderRubric && <div data-testid="quiz-rubric">
        <IsaacContentValueOrChildren value={rubric.value}>
            {rubric.children}
        </IsaacContentValueOrChildren>
    </div>;
}

export function QuizRubricButton({rubric}: {rubric?: ContentDTO}) {
    const { t } = useTranslation();
    const dispatch = useAppDispatch();

    const openQuestionModal = () => {
        dispatch(openActiveModal({
            closeAction: () => {dispatch(closeActiveModal());}, size: "lg",
            title: t("teaching:tests.rubric.modalTitle"), body: <QuizRubric rubric={rubric} />
        }));
    };

    if (rubric) {
        return <Button color={"keyline"} className={siteSpecific("btn-lg text-nowrap", "mb-4 bg-light")}
            title={t("teaching:tests.rubric.buttonTooltip")} onClick={openQuestionModal}
        >
            {t("teaching:tests.rubric.showButton")}
        </Button>;
    }
}

function QuizSection(quizProps: QuizProps & FullQuizInfo) {
    const { t } = useTranslation();
    const {attempt, page, studentUser, user, quizAssignmentId} = quizProps;
    const deviceSize = useDeviceSize();
    const sections = attempt.quiz?.children;
    const section = page && sections?.[page - 1];
    const attribution = attempt.quiz?.attribution;
    const viewingAsSomeoneElse = isDefined(studentUser) && studentUser?.id !== user?.id;
    const accessibilitySettings = useAccessibilitySettings();

    return section ?
        <Row className="question-content-container">
            <Col className={classNames("py-lg-4 question-panel", {"mw-760": isAda})}>
                {viewingAsSomeoneElse && <div className="mb-2">
                    <Trans
                        i18nKey="teaching:tests.viewingAs.notification"
                        components={{
                            strong: <b />,
                        }}
                        values={{ givenName: studentUser?.givenName, familyName: studentUser?.familyName }}
                    />{quizAssignmentId && <> <Trans
                        i18nKey="teaching:tests.viewingAs.returnLink"
                        components={{
                            feedbackLink: <Link to={`/test/assignment/${quizAssignmentId}/feedback`} />,
                        }}
                    /></>}
                </div>}

                <div className="mb-lg-3">
                    <div className="d-flex flex-column align-items-end mb-lg-3">
                        {(isAda || above["lg"](deviceSize)) && <QuizRubricButton rubric={attempt.quiz?.rubric} />}
                    </div>
                    {accessibilitySettings?.SHOW_INACCESSIBLE_WARNING && getAccessibilityTags(attempt.quiz?.tags).map(tag => <InaccessibleContentWarningAlert key={tag} type={tag} />)}
                </div>

                <WithFigureNumbering doc={section}>
                    <IsaacContent doc={section}/>
                </WithFigureNumbering>

                {attribution && <p className="text-muted">
                    <Markup trusted-markup-encoding={"markdown"}>
                        {attribution}
                    </Markup>
                </p>}
            </Col>
        </Row>
        :
        <Alert color="danger">{t("teaching:tests.section.notFound", { page })}</Alert>
    ;
}

export const myQuizzesCrumbs = [{title: siteSpecific("My tests", "Tests"), to: `/tests`}];
export const teacherQuizzesCrumbs = [{title: siteSpecific("Set / manage work", "Tests"), to: siteSpecific("/assigned", "/set_tests")}];
export const viewQuizzesCrumbs = [{title: "View tests", to: "/view_tests"}];
const getCrumbs = (preview: boolean | undefined, isFromAssignment: boolean, user: RegisteredUserDTO) => {
    if (preview && isTeacherOrAbove(user)) {
        return teacherQuizzesCrumbs;
    } else if (isFromAssignment) {
        return myQuizzesCrumbs;
    } else {
        return viewQuizzesCrumbs;
    }
};

const generateQuizTitle = (quiz: IsaacQuizDTO | DetailedQuizSummaryDTO | undefined, preview: boolean | undefined, attempt: QuizAttemptDTO | undefined, studentUser: RegisteredUserDTO | undefined) => {
    let quizTitle = quiz?.title || quiz?.id || "Test";
    if (preview) {
        return `${quizTitle} Preview`;
    }

    if (isDefined(attempt?.completedDate)) {
        quizTitle += " Feedback";
    }
    if (isDefined(studentUser)) {
        quizTitle += i18next.t("teaching:tests.title.studentSuffix", { givenName: studentUser.givenName, familyName: studentUser.familyName });
    }

    return quizTitle;
};

const QuizTitle = (quizProps: QuizProps) => {
    const { t } = useTranslation();
    const {page, pageHelp, preview, studentUser, user, quiz} = quizProps as QuizProps;

    const location = useLocation();
    const isFromAssignment = location.pathname.includes("/assignment/");

    const crumbs = isDefined(studentUser) ? assignmentProgressCrumbs(t) : getCrumbs(preview, isFromAssignment, user);
    if (!isDefined(page) || !isFullQuizProps(quizProps)) {
        const quizTitle = generateQuizTitle(quiz, preview, undefined, studentUser);
        return <TitleAndBreadcrumb currentPageTitle={quizTitle} help={pageHelp}
            intermediateCrumbs={crumbs} icon={{"type": "icon", "icon": "icon-tests"}}
        />;
    } else {
        const {attempt, quizContents: {pageLink}} = quizProps as QuizProps & FullQuizInfo;
        const quizTitle = generateQuizTitle(quiz, preview, attempt, studentUser);

        const sections = attempt.quiz?.children;
        const section = sections && sections[page - 1] as IsaacQuizSectionDTO;
        const sectionTitle = section?.title ?? t("teaching:tests.section.fallbackTitle", { page });
        return <TitleAndBreadcrumb currentPageTitle={sectionTitle} help={pageHelp}
            intermediateCrumbs={[...crumbs, {title: quizTitle, replace: true, to: pageLink()}]}
            icon={{"type": "icon", "icon": "icon-tests"}}
        />;
    }
};

interface QuizPaginationProps {
    finalLabel: string;
}

export function QuizPagination({page, quizContents: {sections, pageLink}, finalLabel}: QuizProps & FullQuizInfo & QuizPaginationProps) {
    const { t } = useTranslation();
    const deviceSize = useDeviceSize();
    if (!page) return;
    
    const sectionCount = Object.keys(sections).length;
    const backLink = pageLink(page > 1 ? page - 1 : undefined);
    const finalSection = page === sectionCount;
    const nextLink = pageLink(!finalSection ? page + 1 : undefined);

    return <div className="d-flex w-100 justify-content-between align-items-center">
        <Button color="keyline" size={below["sm"](deviceSize) ? "sm" : ""} tag={Link} to={backLink}>{t("common:button.back")}</Button>
        <div className="d-none d-md-block">{t("teaching:tests.pagination.position", { page, sectionCount })}</div>
        <Button color="secondary" size={below["sm"](deviceSize) ? "sm" : ""} tag={Link} to={nextLink}>{finalSection ? finalLabel : t("common:button.next")}</Button>
    </div>;
}

export enum SectionProgress {
    NOT_STARTED = "Not started",
    STARTED = "Started",
    COMPLETED = "Completed"
}

function QuizOverview(props: QuizProps & { viewingAsSomeoneElse: boolean }) {
    const {studentUser, quizAssignmentId, viewingAsSomeoneElse, quiz} = props;
    return <div className="mt-4">
        {!isDefined(studentUser?.id) && <QuizHeader {...props as QuizProps & FullQuizInfo} />}
        {viewingAsSomeoneElse && <div className="mb-2">
            <Trans
                i18nKey="teaching:tests.viewingAs.notification"
                components={{
                    strong: <b />,
                }}
                values={{ givenName: studentUser?.givenName, familyName: studentUser?.familyName }}
            />{quizAssignmentId && <> <Trans
                i18nKey="teaching:tests.viewingAs.returnLink"
                components={{
                    feedbackLink: <Link to={`/test/assignment/${quizAssignmentId}/feedback`} />,
                }}
            /></>}
        </div>}
        <QuizRubric rubric={quiz.rubric}/>
        {isFullQuizProps(props) && <QuizDetails {...props} />}
    </div>;
}

function QuizQuestions(props: QuizProps & FullQuizInfo) {
    // Assumes that ids of questions are defined - I don't know why this is not enforced in the editor/backend, because
    // we do unchecked casts of "possibly undefined" content ids to strings almost everywhere
    const questionNumbers = Object.assign({}, ...props.quizContents.questions.map((q, i) => ({[q.id as string]: i + 1})));

    return <QuizAttemptContext.Provider value={{quizAttempt: props.attempt, questionNumbers}}>
        <QuizSection {...props} page={props.page}/>
    </QuizAttemptContext.Provider>;
}

export function QuizContentsComponent(props: QuizProps) {
    const { t } = useTranslation();
    const {quiz, studentUser, user} = props;

    const questions = isFullQuizProps(props) ? props.quizContents.questions : [];
    const sections = isFullQuizProps(props) ? props.quizContents.sections : {};

    const sectionState = (section: IsaacQuizSectionDTO) => {
        const sectionQs = section ? inSection(section, questions) : undefined;
        const isStarted = sectionQs?.some(q => q.bestAttempt !== undefined);
        const isCompleted = sectionQs?.every(q => q.bestAttempt !== undefined);
        return isCompleted ? SectionProgress.COMPLETED : isStarted ? SectionProgress.STARTED : SectionProgress.NOT_STARTED;
    };

    const viewingAsSomeoneElse = isDefined(studentUser) && studentUser?.id !== user?.id;

    const sidebarProps: QuizSidebarProps = {
        quiz,
        totalSections: Object.keys(sections).length,
        currentSection: props.page ? props.page : undefined,
        sectionStates: Object.values(sections).map(section => sectionState(section)),
        sectionTitles: Object.keys(sections).map(k => sections[k].title || t("teaching:tests.sidebar.fallbackTitle", { id: k })),
    };

    return <>
        <QuizTitle {...props} />
        <SidebarLayout show={isPhy}>
            <QuizSidebar {...sidebarProps} />
            <MainContent>
                {!isDefined(props.page)
                    ? <QuizOverview {...props} viewingAsSomeoneElse={viewingAsSomeoneElse} />
                    : <QuizQuestions {...props as QuizProps & FullQuizInfo} page={props.page} /> }
                {props.children}
            </MainContent>
        </SidebarLayout>
    </>;
}
