import { Link } from "react-router-dom";
import React, { HTMLAttributes, ReactNode } from "react";
import { StageAndDifficultySummaryIcons } from "../StageAndDifficultySummaryIcons";
import { ViewingContext} from "../../../../IsaacAppTypes";
import classNames from "classnames";
import { Button, Col, ListGroupItem, ListGroupItemProps } from "reactstrap";
import { CompletionState, GameboardDTO } from "../../../../IsaacApiTypes";
import { above, below, isAda, isDefined, isLoggedIn, isPhy, isStaff, isTeacherOrAbove, siteSpecific, SKILLS_BOOKS, Subject, useDeviceSize } from "../../../services";
import { TitleIcon, TitleIconProps } from "../PageTitle";
import { Markup } from "../markup";
import { closeActiveModal, openActiveModal, selectors, useAppDispatch, useAppSelector, useLazyGetGroupsQuery, useLazyGetMySetAssignmentsQuery, useUnassignGameboardMutation } from "../../../state";
import { getAssigneesByBoard } from "../../pages/SetAssignments";
import { SetAssignmentsModal } from "../modals/SetAssignmentsModal";
import { ExternalLink } from "../ExternalLink";
import { ContentPropertyTags } from "../ContentPropertyTags";
import { LLMFreeTextQuestionIndicator } from "../LLMFreeTextQuestionIndicator";
import { CrossTopicQuestionIndicator } from "../CrossTopicQuestionIndicator";
import { SupersededDeprecatedBoardContentWarning } from "../../navigation/SupersededDeprecatedWarning";
import { SaveBoardButton } from "../SaveBoardButton";
import { BoardItemIndicator } from "../cards/GameboardCard";
import { useBookmarks } from "../../../services/bookmarks";
import { PreviewQuestionButton } from "../PreviewButton";
import { useTranslation } from "react-i18next";

const Breadcrumb = ({breadcrumb}: {breadcrumb: string[]}) => {
    return <>
        {breadcrumb.map(b => <span className="hierarchy-tag" key={b}>{b}</span>)}
    </>;
};

interface StatusDisplayProps extends React.HTMLAttributes<HTMLSpanElement> {
    status: CompletionState;
    showText?: boolean;
}

export const StatusDisplay = (props: StatusDisplayProps) => {
    const { t } = useTranslation();
    const { status, showText, className, ...rest } = props;
    switch (status) {
        case CompletionState.IN_PROGRESS:
            return <span {...rest} className={classNames("d-flex gap-2 status-tag align-items-center", className)}>
                <i className="icon icon-raw icon-in-progress" />
                {showText && t("sci:status.inProgress")}
            </span>;
        case CompletionState.ALL_CORRECT:
            return <span {...rest} className={classNames("d-flex gap-2 status-tag align-items-center", className)}>
                <i className="icon icon-raw icon-correct" />
                {showText && t("common:status.correct")}
            </span>;
        case CompletionState.ALL_INCORRECT:
        case CompletionState.ALL_ATTEMPTED:
            return <span {...rest} className={classNames("d-flex gap-2 status-tag align-items-center", className)}>
                <i className="icon icon-raw icon-attempted" />
                {showText && t("common:status.attempted")}
            </span>;
        case CompletionState.NOT_ATTEMPTED:
            return;
    }
};

export interface ListViewTagProps extends HTMLAttributes<HTMLElement> {
    tag: string;
    url?: string;
}

export interface LinkTagProps {
    linkTags: ListViewTagProps[];
    disabled?: boolean;
}

const LinkTags = ({linkTags, disabled}: LinkTagProps) => {
    return <>
        {linkTags.map(t => {
            const {url, tag, ...rest} = t;
            return url && !disabled ?
                <Link {...rest} to={url} className="card-tag" key={tag}>{tag}</Link> :
                <div {...rest} className={classNames("card-tag", {"disabled": disabled})} key={tag}>{tag}</div>;
        })}
    </>;
};

const QuizLinks = (props: React.HTMLAttributes<HTMLSpanElement> & {previewQuizUrl?: string, quizButton?: ReactNode}) => {
    const { t } = useTranslation();
    const { previewQuizUrl, quizButton, ...rest } = props;
    return <span {...rest} className={classNames(rest.className, "d-flex justify-content-end gap-3")}>
        {previewQuizUrl && <Button to={previewQuizUrl} color={"keyline"} tag={Link} className="set-quiz-button-md h-100">
            {previewQuizUrl.includes("/preview/") ? t("common:button.preview") : t("common:listViews.action.viewTest")}
        </Button>}
        {quizButton}
    </span>;
};

const GameboardAssign = ({board}: {board?: GameboardDTO}) => {
    const { t } = useTranslation();
    const dispatch = useAppDispatch();
    const [ getGroups ] = useLazyGetGroupsQuery();
    const [ getAssignments ] = useLazyGetMySetAssignmentsQuery();
    const [ unassignBoard ] = useUnassignGameboardMutation();

    return <Button 
        color="keyline" 
        onClick={async (e) => {
            e.stopPropagation();
            const {data: groups} = await getGroups(false, true);
            const {data: assignmentsSetByMe} = await getAssignments(undefined, true);
            const groupsByGameboard = getAssigneesByBoard(assignmentsSetByMe);
            
            dispatch(openActiveModal(SetAssignmentsModal({
                board,
                groups: groups ?? [],
                assignees: (isDefined(board) && isDefined(board?.id) && groupsByGameboard[board.id]) || [],
                toggle: () => dispatch(closeActiveModal()),
                unassignBoard
            })));
        }}
    >
        {t("common:button.assign")}
    </Button>;
};

export enum AbstractListViewItemState {
    COMING_SOON = "coming-soon",
    DISABLED = "disabled",
}

type ALVIType = {
    // most ALVIs, represents plain lists with optional difficulties; questions, concepts, books, etc.
    alviType: "item";
    deprecated?: boolean;
    supersededByPath?: string; // –– must contain the prefix as well as the id, e.g. "/questions/{foo}" or "/concepts/{bar}"
    audienceViews?: ViewingContext[];
    status?: CompletionState;
    quizTag?: string; // this is for quick quizzes only, which are currently just gameboards; may change in future
    hasCaret?: boolean;
    linkTags?: ListViewTagProps[];
    allowBookmarking?: boolean; // if set, displays a bookmark for logged-in users that will save the alvi to the user's bookmarks on click
    disableRedirect?: boolean; // the URL is required for bookmarks to show; if we do not want the item to redirect on click, enable
} | {
    // quizzes – have exclusive "preview" and "view test" buttons
    alviType: "quiz";
    previewQuizUrl?: string;
    quizButton?: JSX.Element;
    audienceViews?: ViewingContext[];
    status?: CompletionState;
} | {
    // gameboards – have exclusive "assign" and "save to my decks" buttons
    alviType: "gameboard";
    board?: GameboardDTO;
} | {
    // gameboard builder items – have exclusive checkbox/selectability and audience views, but no links or status indicators
    alviType: "builder";
    deprecated?: boolean;
    supersededByPath?: string;
    audienceViews?: ViewingContext[];
    allowBookmarking?: boolean; // as in item type
    disableRedirect?: boolean; // as in item type
    questionPreviewId?: string; // shows a preview button next to the title; preview opens in modal
};

type ALVILayout = {
    alviLayout: "card";
} | {
    alviLayout: "list";
};

export type AbstractListViewItemProps = {
    // properties of an individual item; can be different per item.
    title?: string;
    icon?: TitleIconProps;
    subject?: Subject;
    subtitle?: string;
    breadcrumb?: string[];
    tags?: string[];
    url?: string;
    state?: AbstractListViewItemState;
    className?: string;
    componentTag?: ListGroupItemProps["tag"];
} & ALVIType;

export type AbstractListViewProps = ALVILayout & {
    // properties of the list as a whole; affect the layout of every item but are not specific to any one item.
    style?: "flat" | "stacked"; // flat = expand horizontally to fit content on one line; stacked = expand vertically, better for mobile or multi-column layouts; undefined = responsive
}

export const AbstractListViewItem = ({title, icon, subject, subtitle, breadcrumb, tags, style, url, state, className, componentTag, ...typedProps}: AbstractListViewItemProps & AbstractListViewProps) => {
    const { t } = useTranslation(); 
    const deviceSize = useDeviceSize();
    const { isBookmarked, bookmarkItem } = useBookmarks();
    const user = useAppSelector(selectors.user.orNull);

    const contentId = (url?.includes("/questions/") || url?.includes("/concepts/")) && url.split("/").slice(-1)[0];

    const isItem = typedProps.alviType === "item";
    const isGameboard = typedProps.alviType === "gameboard";
    const isQuiz = typedProps.alviType === "quiz";
    const isBuilder = typedProps.alviType === "builder";
    const isCard = typedProps.alviLayout === "card";
    const isDisabled = state && [AbstractListViewItemState.COMING_SOON, AbstractListViewItemState.DISABLED].includes(state);

    const isCrossTopic = isAda && tags?.includes("cross_topic");
    const isLLM = tags?.includes("llm_question_page");
    const isSkillsBookQuestion = isPhy && tags?.some(tag => SKILLS_BOOKS.some(book => book === tag));

    const flatLayout = style === "flat" && above['lg'](deviceSize);
    const stackedLayout = style === "stacked" || (isPhy && (isQuiz ? below["lg"](deviceSize) : below["sm"](deviceSize))) || (isAda && below["xs"](deviceSize));
    const wrapTitleTags = below["xs"](deviceSize);

    const cardBody = <>
        <div className="w-100 d-flex flex-row">
            <Col className={classNames("d-flex flex-grow-1", {"mt-3": isCard})}>
                <div className={classNames("position-relative", {"question-progress-icon": isAda, "d-flex vertical-center": flatLayout})}>
                    {icon && <div className="inner-progress-icon">
                        <TitleIcon icon={icon} />
                        {icon.label && isAda && above['sm'](deviceSize) && <div className="icon-title mt-1">{icon.label}</div>}
                    </div>}
                    {isPhy && isItem && typedProps.status && typedProps.status === CompletionState.ALL_CORRECT && <div className="list-view-status-indicator">
                        <StatusDisplay status={typedProps.status} showText={false} />
                    </div>}
                    {isPhy && isItem && state === AbstractListViewItemState.DISABLED && <div className="list-view-status-indicator locked d-flex">
                        <i className="icon icon-raw icon-locked" role="img" aria-label="Locked"/>
                    </div>}
                    {isGameboard && typedProps.board?.contents && <BoardItemIndicator type="list-view" count={typedProps.board.contents.length} />}
                </div>
                <div className={classNames("align-content-center text-overflow-ellipsis", siteSpecific("pe-2 ps-1 ms-n1", "py-3"))}>
                    <div className={classNames("text-wrap mt-n1", {"d-flex": !wrapTitleTags})}>
                        <>
                            {url && !isDisabled && !("disableRedirect" in typedProps && typedProps.disableRedirect)
                                ? (url.startsWith("http")
                                    ? <ExternalLink href={url} className={classNames("alvi-title", {"question-link-title": isPhy || !isQuiz, "title-small": flatLayout})}>
                                        <Markup encoding="latex">{title}</Markup>
                                    </ExternalLink>
                                    : <Link to={url} className={classNames("alvi-title", {"question-link-title": isPhy || !isQuiz, "title-small": flatLayout})}>
                                        <Markup encoding="latex">{title}</Markup>
                                    </Link>
                                )
                                : <span className={classNames("alvi-title", {"question-link-title": isPhy || !isQuiz, "title-small": flatLayout})}>
                                    <Markup encoding="latex">{title}</Markup>
                                </span>
                            }
                            {isItem && typedProps.quizTag && <span className="quiz-level-1-tag ms-sm-2">{typedProps.quizTag}</span>}
                            {(isItem || isBuilder || isQuiz) && <ContentPropertyTags 
                                className={classNames("justify-self-end", {"ms-2": !wrapTitleTags})}
                                deprecated={isQuiz ? undefined : typedProps.deprecated}
                                supersededByPath={isQuiz ? undefined : typedProps.supersededByPath}
                                tags={tags}
                            />}
                        </>
                    </div>
                    {subtitle && <div className="small text-muted text-wrap d-flex align-items-center">
                        {isSkillsBookQuestion && <i className="icon icon-book me-1"/>}
                        <Markup encoding="latex">{subtitle}</Markup>
                    </div>}
                    {!flatLayout && breadcrumb && <span className="hierarchy-tags d-flex flex-wrap mw-auto">
                        <Breadcrumb breadcrumb={breadcrumb}/>
                    </span>}
                    {(isItem || isBuilder || (isQuiz && isPhy)) && stackedLayout && typedProps.audienceViews && <div className="d-flex mt-1">
                        <StageAndDifficultySummaryIcons audienceViews={typedProps.audienceViews} stack stageOnly={isQuiz}/>
                    </div>}
                    {(isCrossTopic || isLLM) && <div className={classNames("d-flex flex-wrap gap-2 mt-1", {"mt-2": isPhy || !stackedLayout})}>
                        {isCrossTopic && <CrossTopicQuestionIndicator small />}
                        {isLLM && <LLMFreeTextQuestionIndicator small />}
                    </div>}
                    {isPhy && isItem && stackedLayout && typedProps.status && typedProps.status !== CompletionState.ALL_CORRECT &&
                        <StatusDisplay status={typedProps.status} showText className="py-1" />
                    }
                    {isGameboard && stackedLayout && isDefined(typedProps.board) && <div className="d-flex pt-3 gap-3">
                        {/* note order flipped relative to non-stackedLayout to keep Assign at highest priority visually */}
                        {isTeacherOrAbove(user) && <GameboardAssign board={typedProps.board} />}
                        <SaveBoardButton board={typedProps.board} color="keyline" size="sm" />
                    </div>}
                    {isItem && typedProps.linkTags && <div className="d-flex py-3 flex-wrap">
                        <LinkTags linkTags={typedProps.linkTags}/>
                    </div>}
                    {isQuiz && stackedLayout && <div className={classNames("d-flex align-items-center mt-2")}>
                        <QuizLinks previewQuizUrl={typedProps.previewQuizUrl} quizButton={typedProps.quizButton}/>
                    </div>}
                </div>
                {isBuilder && typedProps.questionPreviewId && <PreviewQuestionButton id={typedProps.questionPreviewId} />}
            </Col>
            {!stackedLayout &&
                <>
                    {isPhy && isItem && typedProps.status && typedProps.status !== CompletionState.ALL_CORRECT && <StatusDisplay status={typedProps.status} showText className="ms-2 me-3" />}
                    {flatLayout && breadcrumb && <div className="list-view-border wf-10 pe-3 d-flex align-items-center">
                        <span className="hierarchy-tags d-flex flex-wrap mw-auto">
                            <Breadcrumb breadcrumb={breadcrumb}/>
                        </span>
                    </div>}
                    {(isItem || isBuilder || (isQuiz && isPhy)) && typedProps.audienceViews && <div className={classNames("d-none d-md-flex", isQuiz ? "quiz-stage" : `justify-content-end ${siteSpecific("wf-13", "wf-16")}`, {"list-view-border": (isPhy || isBuilder) && typedProps.audienceViews.length > 0})}>
                        <StageAndDifficultySummaryIcons audienceViews={typedProps.audienceViews} stack stageOnly={isQuiz} className={siteSpecific("w-100", "py-3 pe-3")}/>
                    </div>}
                    {isGameboard && typedProps.board && <div className="d-flex align-items-center justify-content-end gap-3 ms-3">
                        <SaveBoardButton board={typedProps.board} color="keyline" size="sm" />
                        {isTeacherOrAbove(user) && <GameboardAssign board={typedProps.board} />}
                    </div>}
                    {isQuiz && <div className="d-flex align-items-center justify-content-end ms-2">
                        <QuizLinks previewQuizUrl={typedProps.previewQuizUrl} quizButton={typedProps.quizButton}/> 
                    </div>}
                    {(isItem || isBuilder) && isPhy && contentId && typedProps.allowBookmarking && isLoggedIn(user) && <div
                        className="alvi-bookmark-container"
                    >
                        <button 
                            className={classNames("alvi-bookmark", {"saved": isBookmarked(contentId)})} 
                            onClick={() => bookmarkItem(contentId)}
                            type="button"
                            aria-label={isBookmarked(contentId) ? t("sci:button.removeBookmark") : t("sci:button.addBookmark")}
                        /> 
                    </div>
                    }
                </>
            }
            {isItem && typedProps.hasCaret && <div className="list-caret align-content-center" aria-hidden="true">
                <i className="icon icon-chevron-right" aria-hidden="true"/>
            </div>}
        </div>
        {isGameboard && isStaff(user) && <SupersededDeprecatedBoardContentWarning hideFullDetails gameboard={typedProps.board} className="mt-4" />}
    </>;

    return <ListGroupItem
        className={classNames(
            "content-summary-item", 
            {"thin": flatLayout},
            {"correct": isItem && typedProps.status === CompletionState.ALL_CORRECT},
            className, 
            state
        )} 
        data-bs-theme={subject && state !== AbstractListViewItemState.COMING_SOON ? subject : "neutral"}
        data-testid={"list-view-item"}
        tag={componentTag}
    >
        {cardBody}
    </ListGroupItem>;
};
