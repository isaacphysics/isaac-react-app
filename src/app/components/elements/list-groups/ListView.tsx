import React, { lazy } from "react";
import { AbstractListViewItem, AbstractListViewItemProps, AbstractListViewItemState, AbstractListViewProps } from "./AbstractListViewItem";
import { ShortcutResponse, ViewingContext } from "../../../../IsaacAppTypes";
import { determineAudienceViews } from "../../../services/userViewingContext";
import { addUrlParams, BOOK_DETAIL_ID_SEPARATOR, DOCUMENT_TYPE, documentTypePathPrefix, getThemeFromContextAndTags, HUMAN_STATUS, ISAAC_BOOKS, isAda, isEventLeaderOrStaff, isPhy, isTeacherOrAbove, PATHS, QUESTION_STATUS_TO_ICON, SEARCH_RESULT_TYPE, siteSpecific, Subject, TAG_ID, TAG_LEVEL, tags, useDeviceSize } from "../../../services";
import { Button, ListGroup } from "reactstrap";
import { AffixButton } from "../AffixButton";
import { CompletionState, ContentSummaryDTO, GameboardDTO, IsaacWildcard, QuizSummaryDTO } from "../../../../IsaacApiTypes";
import { Link } from "react-router-dom";
import { openActiveModal, selectors, useAppDispatch, useAppSelector } from "../../../state";
import { UnionToIntersection } from "@reduxjs/toolkit/dist/tsHelpers";
import classNames from "classnames";
import { TitleIconProps } from "../PageTitle";
import { IconProps } from "../svg/HexIcon";
import { SetQuizzesModal } from "../modals/SetQuizzesModal";
import { useTranslation } from "react-i18next";
import i18next from "i18next";

const DraggableListViewWrapper = lazy(() => import("../DraggableListViewItemWrapper"));

function getBreadcrumb(tagIds: TAG_ID[] = []): string[] {
    return tags.getByIdsAsHierarchy(tagIds).filter((_t, i) => !isAda || i !== 0).map(tag => tag.title);
}

type alviTypes = AbstractListViewItemProps["alviType"];
type alviLayouts = AbstractListViewProps["alviLayout"];

type ListViewItemBaseProps<T extends alviTypes, L extends alviLayouts> = 
    Extract<AbstractListViewItemProps, {alviType: T}> & Extract<AbstractListViewProps, {alviLayout: L}>; 

type QuestionListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ContentSummaryDTO;
    hideIconLabel?: boolean;
    linkedBoardId?: string;
    linkedBookSection?: string;
    lockedIds?: string[];
}

export const QuestionListViewItem = (props : QuestionListViewItemProps) => {
    const { item, hideIconLabel, linkedBoardId, linkedBookSection, lockedIds, ...rest } = props;
    const breadcrumb = (isPhy || rest.hasCaret) ? getBreadcrumb(item.tags as TAG_ID[]) : undefined;
    const audienceViews: ViewingContext[] = determineAudienceViews(item.audience);
    const pageSubject = useAppSelector(selectors.pageContext.subject);
    const itemSubject = getThemeFromContextAndTags(pageSubject, tags.getSubjectTags((item.tags || []) as TAG_ID[]).map(t => t.id));
    const bookSectionUrlParams = linkedBookSection ? (linkedBoardId ? linkedBookSection.replace("?", "&") : linkedBookSection) : "";
    const url = `/${documentTypePathPrefix[DOCUMENT_TYPE.QUESTION]}/${item.id}` + (linkedBoardId ? `?board=${linkedBoardId}` : "") + bookSectionUrlParams;
    const state = item.state ?? CompletionState.NOT_ATTEMPTED;
    const locked = !!item.id && !!lockedIds?.includes(item.id);

    const icon: TitleIconProps = { type: "icon", label: hideIconLabel ? undefined : locked ? "Locked" : linkedBoardId ? HUMAN_STATUS[state] : i18next.t("common:listViews.question.label"),
        icon: isPhy
            ? {name: "icon-question", size: "lg"}
            : locked
                ? {name: "icon-lock", size: "lg", altText: "Locked question icon", color: "tertiary"}
                : {name: QUESTION_STATUS_TO_ICON[state], size: hideIconLabel ? "md" : "lg", altText: classNames(HUMAN_STATUS[state], "question icon"), color: "tertiary", raw: true}
    };

    return <AbstractListViewItem
        {...rest}
        state={locked ? AbstractListViewItemState.DISABLED : rest.state}
        icon={icon}
        title={item.title ?? ""}
        subject={itemSubject !== "neutral" ? itemSubject : undefined}
        tags={item.tags}
        supersededByPath={item.supersededBy ? `/questions/${item.supersededBy}` : undefined}
        deprecated={item.deprecated}
        subtitle={item.subtitle}
        breadcrumb={breadcrumb}
        status={item.state}
        url={url}
        audienceViews={audienceViews}
    />;
};

type ConceptListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ContentSummaryDTO;
    linkedBookSection?: string;
}

export const ConceptListViewItem = ({item, linkedBookSection, ...rest}: ConceptListViewItemProps) => {
    const pageSubject = useAppSelector(selectors.pageContext.subject);
    const itemSubject = getThemeFromContextAndTags(pageSubject, tags.getSubjectTags((item.tags || []) as TAG_ID[]).map(t => t.id));
    const breadcrumb = rest.hasCaret ? getBreadcrumb(item.tags as TAG_ID[]) : undefined;
    const url = `/${documentTypePathPrefix[DOCUMENT_TYPE.CONCEPT]}/${item.id}${linkedBookSection ?? ""}`;
    const icon: TitleIconProps & {icon: IconProps} = {type: "icon", icon: {name: "icon-concept", size: "lg"}};
    
    if (isAda) {
        icon.label = "Concept";
        icon.alt = "Concept page icon";
        icon.icon.color = "tertiary";
    }

    return <AbstractListViewItem
        icon={icon}
        title={item.title ?? ""}
        subject={itemSubject !== "neutral" ? itemSubject : undefined}
        tags={item.tags}
        supersededByPath={item.supersededBy ? `/concepts/${item.supersededBy}` : undefined}
        deprecated={item.deprecated}
        subtitle={item.summary ?? item.subtitle}
        breadcrumb={breadcrumb}
        url={url}
        {...rest}
    />;
};

type TopicListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ContentSummaryDTO;
}

export const TopicListViewItem = ({item, ...rest}: TopicListViewItemProps) => {
    const pageSubject = useAppSelector(selectors.pageContext.subject);
    const itemSubject = getThemeFromContextAndTags(pageSubject, tags.getSubjectTags((item.tags || []) as TAG_ID[]).map(t => t.id));
    const breadcrumb = rest.hasCaret ? getBreadcrumb(item.tags as TAG_ID[]) : undefined;
    const url = `/${documentTypePathPrefix[DOCUMENT_TYPE.TOPIC_SUMMARY]}/${item.id?.slice("topic_summary_".length)}`;
    const icon: TitleIconProps = {type: "icon", label: i18next.t("common:label.topic"), icon: {name: "icon-topic", size: "lg", altText: "Topic summary page icon", color: "tertiary"}};

    return <AbstractListViewItem
        icon={icon}
        title={item.title ?? ""}
        subject={itemSubject !== "neutral" ? itemSubject : undefined}
        subtitle={item.subtitle}
        breadcrumb={breadcrumb}
        url={url}
        {...rest}
    />;
};

type EventListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ShortcutResponse;
}

export const EventListViewItem = ({item, ...rest}: EventListViewItemProps) => {
    const itemSubject = tags.getSpecifiedTag(TAG_LEVEL.subject, item.tags as TAG_ID[])?.id as Subject;
    const url = `/${documentTypePathPrefix[DOCUMENT_TYPE.EVENT]}/${item.id}`;
    const icon: TitleIconProps & {icon: IconProps} = {type: "icon", icon: {name: "icon-events", size: "lg"}};

    if (isAda) {
        icon.label = "Event";
        icon.alt = "Event page icon";
        icon.icon.color = "tertiary";
    }

    return <AbstractListViewItem
        icon={icon}
        title={item.title ?? ""}
        subject={itemSubject}
        subtitle={item.subtitle}
        tags={item.tags}
        url={url}
        {...rest}
    />;
};

type QuizListViewItemProps = ListViewItemBaseProps<"quiz", "list" | "card"> & {
    item: QuizSummaryDTO;
    isQuizSetter?: boolean;
    useViewQuizLink?: boolean;
}

export const QuizListViewItem = ({item, isQuizSetter, useViewQuizLink, ...rest}: QuizListViewItemProps) => {
    const { t } = useTranslation();
    const dispatch = useAppDispatch();
    const user = useAppSelector(selectors.user.orNull);
    const itemSubject = tags.getSpecifiedTag(TAG_LEVEL.subject, item.tags as TAG_ID[])?.id as Subject;
    const quizButton = isQuizSetter ?
        <AffixButton size="md" color="solid" onClick={() => dispatch(openActiveModal(SetQuizzesModal({quiz: item})))} affix={{ affix: "icon-arrow-right", position: "suffix", type: "icon", affixClassName: "ms-2 icon-color-white" }}>
            {t("common:button.setTest")}
        </AffixButton> :
        <AffixButton size="md" color="solid" to={`/${documentTypePathPrefix[DOCUMENT_TYPE.QUIZ]}/attempt/${item.id}`} tag={Link} affix={{ affix: "icon-arrow-right", position: "suffix", type: "icon", affixClassName: "ms-2 icon-color-white" }}>
            {t("common:listViews.action.takeTest")}
        </AffixButton>;

    // If the user is event admin or above, and the quiz is hidden from teachers, then show that
    // Otherwise, show if the quiz is visible to students
    const roleVisibilitySummary = (quiz: QuizSummaryDTO): string | undefined => {
        if (isEventLeaderOrStaff(user) && quiz.hiddenFromRoles && quiz.hiddenFromRoles?.includes("TEACHER")) {
            return t("common:listViews.hiddenFromTeachers");
        }
        if (((quiz.hiddenFromRoles && !quiz.hiddenFromRoles?.includes("STUDENT")) || quiz.visibleToStudents)) {
            return t("common:listViews.visibleToStudents");
        }
    };

    return <AbstractListViewItem
        icon={siteSpecific({type: "icon", icon: {name: "icon-tests", size: "lg"}}, undefined)}
        title={item.title ?? ""}
        subtitle={isTeacherOrAbove(user) ? roleVisibilitySummary(item) : undefined}
        subject={itemSubject}
        audienceViews={determineAudienceViews(item.audience)}
        previewQuizUrl={useViewQuizLink ? `/test/view/${item.id}` : `/test/preview/${item.id}`}
        quizButton={useViewQuizLink ? undefined : quizButton}
        className={siteSpecific(undefined, "px-4 py-2")}
        tags={item.tags}
        {...rest}
    />;
};

type ALVIGameboard = GameboardDTO & {type?: string};

export const convertToALVIGameboard = (gameboard: GameboardDTO): ALVIGameboard => {
    return {...gameboard, type: SEARCH_RESULT_TYPE.GAMEBOARD};
};
export const convertToALVIGameboards = (gameboards: GameboardDTO[]): ALVIGameboard[] => {
    return gameboards.map(convertToALVIGameboard);
};
type QuestionDeckListViewItemProps = ListViewItemBaseProps<"gameboard", "list" | "card"> & {
    item: ALVIGameboard;
    linkedBookSection?: string;
}

export const QuestionDeckListViewItem = ({item, linkedBookSection, ...rest}: QuestionDeckListViewItemProps) => {
    const { t } = useTranslation();
    const questionTagsCountMap = item.contents?.filter(c => c.contentType === "isaacQuestionPage").map(q => q.tags as TAG_ID[]).reduce((acc, tags) => {
        tags?.forEach(tag => {
            acc[tag] = (acc[tag] || 0) + 1;
        });
        return acc;
    }, {} as Record<TAG_ID, number>);

    const questionSubjects = tags.allSubjectTags.filter(s => Object.keys(questionTagsCountMap || {}).includes(s.id));
    const questionTags = Object.entries(questionTagsCountMap || {}).filter(([tagId]) => tags.allTopicTags.includes(tags.getById(tagId as TAG_ID))).sort((a, b) => b[1] - a[1]).map(([tagId]) => tagId);
    const breadcrumb = questionTags.map(tagId => tags.getById(tagId as TAG_ID)?.title).slice(0, 3);

    const url = `${PATHS.GAMEBOARD}${linkedBookSection ?? ""}#${item.id}`;

    return <AbstractListViewItem
        icon={{type: "icon", icon: {name: "icon-question-deck", size: "lg"}}}
        title={item.title ?? t("common:listViews.noTitle")}
        subject={questionSubjects.length === 1 ? questionSubjects[0].id as Subject : undefined}
        breadcrumb={breadcrumb}
        url={url}
        board={item}
        {...rest}
    />;
};

type QuickQuizListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ShortcutResponse;
}

export const QuickQuizListViewItem = ({item, ...rest}: QuickQuizListViewItemProps) => {
    const { t } = useTranslation();
    const breadcrumb = getBreadcrumb(item.tags as TAG_ID[]);
    const audienceViews: ViewingContext[] = determineAudienceViews(item.audience);
    const itemSubject = tags.getSpecifiedTag(TAG_LEVEL.subject, item.tags as TAG_ID[])?.id as Subject;
    const url = `${PATHS.GAMEBOARD}#${item.id}`;

    return <AbstractListViewItem
        icon={{type: "icon", icon: {name: "icon-question", size: "lg"}}}
        title={item.title ?? ""}
        subject={itemSubject}
        subtitle={item.subtitle}
        breadcrumb={breadcrumb}
        status={item.state}
        quizTag={t("sci:label.level1") /* Quick quizzes are currently just gameboards. This tag doesn't exist yet in the content. */}
        url={url}
        audienceViews={audienceViews}
        {...rest}
    />;
};

type GenericListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ShortcutResponse;
}

export const GenericListViewItem = ({item, ...rest}: GenericListViewItemProps) => {
    const breadcrumb = getBreadcrumb(item.tags as TAG_ID[]);
    const audienceViews: ViewingContext[] = determineAudienceViews(item.audience);
    const itemSubject = tags.getSpecifiedTag(TAG_LEVEL.subject, item.tags as TAG_ID[])?.id as Subject;
    const url = `/${documentTypePathPrefix[DOCUMENT_TYPE.GENERIC]}/${item.id}`;
    const icon: TitleIconProps & {icon: IconProps} = {type: "icon", icon: {name: "icon-info", size: "lg"}};

    if (isAda) {
        icon.label = "Info";
        icon.alt = "Generic page icon";
        icon.icon.color = "tertiary";
    }

    return <AbstractListViewItem
        icon={icon}
        title={item.title ?? ""}
        subject={itemSubject}
        subtitle={item.summary ?? item.subtitle}  // summary more useful than subtitle, if present.
        tags={item.tags}
        supersededByPath={item.supersededBy ? `/pages/${item.supersededBy}` : undefined}
        deprecated={item.deprecated}
        breadcrumb={breadcrumb}
        status={item.state}
        url={url}
        audienceViews={audienceViews}
        {...rest}
    />;
};

type ShortcutListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ShortcutResponse;
    linkedBoardId?: string;
    linkedBookSection?: string;
}

export const ShortcutListViewItem = ({item, linkedBoardId, linkedBookSection, ...rest}: ShortcutListViewItemProps) => {
    const { t } = useTranslation();
    const breadcrumb = getBreadcrumb(item.tags as TAG_ID[]);
    const audienceViews: ViewingContext[] = determineAudienceViews(item.audience);
    const itemSubject = tags.getSpecifiedTag(TAG_LEVEL.subject, item.tags as TAG_ID[])?.id as Subject;
    const boardUrlParams = linkedBoardId ? `?board=${linkedBoardId}` : "";
    const bookSectionUrlParams = linkedBookSection ? (linkedBoardId ? linkedBookSection.replace("?", "&") : linkedBookSection) : "";
    const url = addUrlParams(`${item.url}${item.hash ? `#${item.hash}` : ""}`, `${boardUrlParams}${bookSectionUrlParams}`);
    const subtitle = (item as IsaacWildcard).description ?? item.summary ?? item.subtitle;
    const icon: TitleIconProps = isPhy ?
        {type: "icon", icon: {name: url.includes("concepts/") ? "icon-concept" : item.className?.includes("wildcard-list-view") ? "icon-wildcard" : "icon-info", size: "lg"}} :
        {type: "icon", icon: {name: "icon-info-filled", size: "lg", color: "tertiary"}, label: t("ada:listViews.shortcut.label"), alt: "Shortcut page icon" };

    return <AbstractListViewItem
        icon={icon}
        title={item.title ?? ""}
        subject={itemSubject}
        subtitle={subtitle}
        tags={item.tags}
        breadcrumb={breadcrumb}
        status={item.state}
        url={url}
        audienceViews={audienceViews}
        className={item.className}
        {...rest}
    />;
};

type BookIndexListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ShortcutResponse;
}

export const BookIndexListViewItem = ({item, ...rest}: BookIndexListViewItemProps) => {
    const itemSubject = tags.getSpecifiedTag(TAG_LEVEL.subject, item.tags as TAG_ID[])?.id as Subject;

    return <AbstractListViewItem
        {...item}
        icon={{type: "icon", icon: {name: "icon-book", size: "lg"}}}
        url={`/${documentTypePathPrefix[DOCUMENT_TYPE.BOOK_INDEX_PAGE]}/${item.id?.slice("book_".length)}`}
        subject={itemSubject}
        state={undefined}
        {...rest}
    />;
};

type BookDetailListViewItemProps = ListViewItemBaseProps<"item", "list" | "card"> & {
    item: ShortcutResponse;
}

export const BookDetailListViewItem = ({item, ...rest}: BookDetailListViewItemProps) => {
    const itemSubject = tags.getSpecifiedTag(TAG_LEVEL.subject, item.tags as TAG_ID[])?.id as Subject;
    const itemBook = ISAAC_BOOKS.find((book) => item.tags?.includes(book.tag));

    return <AbstractListViewItem
        {...item}
        icon={{type: "icon", icon: {name: "icon-generic", size: "lg"}}}
        title={`${item.subtitle ? (item.subtitle + " ") : ""}${item.title}`}
        subtitle={itemBook?.title}
        url={itemBook ? `/${documentTypePathPrefix[DOCUMENT_TYPE.BOOK_INDEX_PAGE]}/${item.id?.replace(BOOK_DETAIL_ID_SEPARATOR, "/").slice("book_".length)}` : undefined}
        subject={itemSubject}
        state={undefined}
        {...rest}
    />;
};

type BuilderListViewItemProps = ListViewItemBaseProps<"builder", "list" | "card"> & {
    item: ContentSummaryDTO;
    index?: number;
    totalItems?: number;
    onMove?: (id: string, adjustment: number) => void;
    onDelete?: (id: string) => void;
}

export const BuilderListViewItem = (props: BuilderListViewItemProps) => {
    const { item, index, onDelete, onMove, totalItems, ...rest } = props;
    const audienceViews: ViewingContext[] = determineAudienceViews(item.audience);
    const pageSubject = useAppSelector(selectors.pageContext.subject);
    const itemSubject = getThemeFromContextAndTags(pageSubject, tags.getSubjectTags((item.tags || []) as TAG_ID[]).map(t => t.id));
    const state = item.state ?? CompletionState.NOT_ATTEMPTED;

    const url = `/${documentTypePathPrefix[item.type as keyof typeof documentTypePathPrefix]}/${item.id}`;

    const topicTag = tags.getSpecifiedTag(TAG_LEVEL.topic, item.tags as TAG_ID[]);
    const topic = topicTag ? topicTag.alias ?? topicTag.title : undefined;

    const icon: TitleIconProps = { type: "icon", label: i18next.t("common:listViews.question.label"),
        icon: isPhy
            ? {name: "icon-question", size: "md"}
            : {name: QUESTION_STATUS_TO_ICON[CompletionState.NOT_ATTEMPTED], size: "md", altText: classNames(HUMAN_STATUS[state], "question icon"), color: "tertiary", raw: true}
    };

    const deviceSize = useDeviceSize();

    return <DraggableListViewWrapper id={item.id ?? ""} index={index ?? -1}>
        {deviceSize !== "xs" && <div className="d-flex vertical-center rounded-2">
            <div className="d-flex flex-column align-items-center">
                <button type="button" title={i18next.t("common:listViews.moveUp")} className="btn btn-blank p-0 m-0 border-0" onClick={() => onMove?.(item.id ?? "", -1)} disabled={index === 0}>
                    <i className={classNames("icon icon-chevron-up", index === 0 ? "icon-color-disabled" : "icon-color-muted-hoverable icon-color-theme-on-hover" )} />
                </button>
                <i aria-label={i18next.t("common:label.dragToReorder")} className="mx-1 grab-cursor icon icon-md icon-drag-indicator icon-color-black" />
                <button type="button" title={i18next.t("common:listViews.moveDown")} className="btn btn-blank p-0 m-0 border-0" onClick={() => onMove?.(item.id ?? "", 1)} disabled={!!(totalItems && index === totalItems - 1)}>
                    <i className={classNames("icon icon-chevron-down", totalItems && index === totalItems - 1 ? "icon-color-disabled" : "icon-color-muted-hoverable icon-color-theme-on-hover" )} />
                </button>
            </div>
        </div>}
        <AbstractListViewItem
            {...rest}
            componentTag={"div"}
            icon={deviceSize !== "xs" ? icon : undefined}
            title={item.title ?? ""}
            subtitle={item.subtitle}
            subject={itemSubject !== "neutral" ? itemSubject : undefined}
            url={url}
            tags={item.tags}
            deprecated={item.deprecated}
            supersededByPath={item.supersededBy ? `/questions/${item.supersededBy}` : undefined}
            style="flat"
            breadcrumb={topic ? [topic] : undefined}
            audienceViews={audienceViews}
            className="flex-grow-1 align-content-center bg-transparent"
            questionPreviewId={item.id}
            disableRedirect
        />
        <Button className="delete-button" color={siteSpecific("solid", "keyline")} onClick={(e) => {if (item.id && onDelete) onDelete(item.id); e.preventDefault();}}>
            <img src="/assets/common/icons/bin.svg" alt="Delete board"/>
        </Button>
    </DraggableListViewWrapper>;
};

export type CustomListViewItemProps = ListViewItemBaseProps<"item", "list" | "list" | "card"> & {
    item: Omit<Extract<AbstractListViewItemProps, {alviType: "item"}>, "alviType"> & {
        type?: string;
    }
}

export const CustomListViewItem = ({item, ...rest}: CustomListViewItemProps) => {
    return <AbstractListViewItem
        {...item}
        {...rest}
    />;
};

export const transformItemsForCustomListView = (item: CustomListViewItemProps['item'] | null): CustomListViewItemProps['item'] => {
    if (!item) return {type: "custom"};
    return {...item, type: "custom"};
};

type ListViewItemProps =
    | QuestionListViewItemProps
    | ConceptListViewItemProps
    | EventListViewItemProps
    | QuizListViewItemProps
    | QuestionDeckListViewItemProps
    | QuickQuizListViewItemProps
    | GenericListViewItemProps
    | ShortcutListViewItemProps
    | BookIndexListViewItemProps
    | BookDetailListViewItemProps
    | BuilderListViewItemProps
    | CustomListViewItemProps
;

type ListViewProps<T, G extends alviTypes, L extends alviLayouts> = {
    className?: string;
    id?: string;
} & (
    {
        items: Required<T> extends Required<Extract<ListViewItemProps, {alviType: G, alviLayout: L}>['item']> ? T[] : never;
        type: G;
    }
    & Omit<UnionToIntersection<Extract<ListViewItemProps, {alviType: G, alviLayout: L}>>, "item" | keyof AbstractListViewItemProps | "alviLayout">
)

// ListView type system in excessive detail:
//   ListView is a wrapper component for rendering a group of various types of ListViewItems. The idea is that ListView is always the component you want when
//   building anything; there is no need to know the details of which ListViewItem is being rendered. You merely provide the "type" of ListView, the "layout"
//   (i.e. list / cards), and then pass in the items you want to render.

//   The different types exist to allow the underlying AbstractListViewItem to render different types of item. The most common type is "item", used for questions,
//   concepts, search results... – these have titles, subtitles, tags, and a url (e.g. ContentSummaryDTOs, ShortcutResponses). The other types are "gameboard",
//   which have exclusive "Assign" buttons for teachers, and "quiz", which have exclusive "Preview" and "Take quiz" buttons.

//   On to the typing. ListView has two generic types, T and G, which should not be specified directly in a component – if TS can infer them, you're using it
//   right. T is the type of the items being passed in; G is the type of ListView being rendered ("item" | "gameboard" | "quiz").

//   In order to ensure that the items being passed in are valid under the context of type G, T is not immediately inferred from the items prop. Instead, it is
//   checked against the union of all possible ListViewItem prop types, provided that ListViewItem is of the type G. The items prop is valid if its type extends
//   the type of any single ListViewItem type of type G. We use `Required` as most of these types (e.g. ContentSummaryDTO) are fully optional by nature.

//   The second part of the type system is the {...rest} props. These are props that can be passed to an individual ListViewItem type; for example, a
//   QuestionListViewItem can have a `linkedBoardId` prop, which is not present on a ConceptListViewItem. In a ListView where this is prop is set
//   (<ListView type="item" linkedBoardId="123" items={...} />), all question items will have the `linkedBoardId` prop passed to them. The prop is ignored on
//   other item types.

//   These type of {...rest} props is calculated similarly to the items prop. However, with items, we wanted validity to be checked entirely against a single
//   ListViewItem type. Here, we want to allow props that are valid on any ListViewItem of type G, even if they are not valid on another. As such, we need convert
//   the union of all ListViewItem types of type G into an intersection, as to obtain all props for that type.

const failedToRender = (item: unknown) => {
    // Do not render an item if there is no matching DOCUMENT_TYPE
    console.error("Not able to display item as a ListViewItem: ", item);
    return null;
};

export const ListView = <T extends {type?: string}, G extends alviTypes>(props: ListViewProps<T, G, "list">) => {
    const {items, id, className, type, ...rest} = props;
    return <ListGroup className={classNames("link-list list-group-links", className)} id={id}>
        {(() => {
            switch (type) {
                case "item": {
                    const lviProps = {...rest, alviType: "item" as const, alviLayout: "list" as const};
                    return items.map((item, index) => {
                        switch (item.type) {
                            case (DOCUMENT_TYPE.GENERIC):
                                return <GenericListViewItem key={index} item={item} {...lviProps} />;
                            case (SEARCH_RESULT_TYPE.SHORTCUT):
                                return <ShortcutListViewItem key={index} item={item} {...lviProps} />;
                            case (DOCUMENT_TYPE.QUESTION):
                            case (DOCUMENT_TYPE.FAST_TRACK_QUESTION):
                                return <QuestionListViewItem key={index} item={item} {...lviProps} />;
                            case (DOCUMENT_TYPE.CONCEPT):
                                return <ConceptListViewItem key={index} item={item} {...lviProps} />;
                            case (DOCUMENT_TYPE.TOPIC_SUMMARY):
                                if(isAda) return <TopicListViewItem key={index} item={item} {...lviProps} />;
                                return <GenericListViewItem key={index} item={item} {...lviProps} />;
                            case (DOCUMENT_TYPE.EVENT):
                                return <EventListViewItem key={index} item={item} {...lviProps} />;
                            case DOCUMENT_TYPE.BOOK_INDEX_PAGE:
                                if(isPhy) return <BookIndexListViewItem key={index} item={item} {...lviProps} />;
                                return <GenericListViewItem key={index} item={item} {...lviProps} />;
                            case SEARCH_RESULT_TYPE.BOOK_DETAIL_PAGE:
                                if(isPhy) return <BookDetailListViewItem key={index} item={item} {...lviProps} />;
                                return <GenericListViewItem key={index} item={item} {...lviProps} />;
                            case "custom":
                                return <CustomListViewItem key={index} item={item} {...lviProps} />;
                            default:
                                return failedToRender(item);
                        }
                    });
                } 
                case "gameboard": {
                    const lviProps = {...rest, alviType: "gameboard" as const, alviLayout: "list" as const};
                    return items.map((item, index) => {
                        switch (item.type) {
                            case SEARCH_RESULT_TYPE.GAMEBOARD:
                                return <QuestionDeckListViewItem key={index} item={item} {...lviProps} />;
                            default:
                                return failedToRender(item);
                        }
                    });
                }
                case "quiz": {
                    const lviProps = {...rest, alviType: "quiz" as const, alviLayout: "list" as const};
                    return items.map((item, index) => {
                        switch (item.type) {
                            case (DOCUMENT_TYPE.QUIZ):
                                return <QuizListViewItem key={index} item={item} {...lviProps} />;
                            default:
                                return failedToRender(item);
                        }
                    });
                }
                case "builder": {
                    const lviProps = {...rest, alviType: "builder" as const, alviLayout: "list" as const};
                    return items.map((item, index) => {
                        switch (item.type) {
                            case (DOCUMENT_TYPE.QUESTION):
                            case (DOCUMENT_TYPE.FAST_TRACK_QUESTION):
                                return <BuilderListViewItem key={index} index={index} item={item} {...lviProps}  />;
                            default:
                                return failedToRender(item);
                        }
                    });
                }
                default:
                    return null;
            }
        })()}
    </ListGroup>;
};

export const ListViewCards = <T extends {type?: string}, G extends alviTypes>(props: ListViewProps<T, G, "card">) => {
    const {items, id, className, type, ...rest} = props;
    return <ListGroup className={classNames("link-list list-group-links list-view-card-container link-list list-group-links p-0 m-0 flex-row row-cols-1 row-cols-lg-2 row", className)} id={id}>
        {(() => {
            switch (type) {
                case "item": {
                    const lviProps = {...rest, alviType: "item" as const, alviLayout: "card" as const};
                    return items.map((item, index) => {
                        switch (item.type) {
                            case (DOCUMENT_TYPE.GENERIC):
                                return <GenericListViewItem key={index} item={item} {...lviProps} />;
                            case (SEARCH_RESULT_TYPE.SHORTCUT):
                                return <ShortcutListViewItem key={index} item={item} {...lviProps} />;
                            case (DOCUMENT_TYPE.QUESTION):
                            case (DOCUMENT_TYPE.FAST_TRACK_QUESTION):
                                return <QuestionListViewItem key={index} item={item} {...lviProps} />;
                            case (DOCUMENT_TYPE.CONCEPT):
                                return <ConceptListViewItem key={index} item={item} {...lviProps} />;
                            case (DOCUMENT_TYPE.TOPIC_SUMMARY):
                                if(isAda) return <TopicListViewItem key={index} item={item} {...lviProps} />;
                                return <GenericListViewItem key={index} item={item} {...lviProps} />;
                            case (DOCUMENT_TYPE.EVENT):
                                return <EventListViewItem key={index} item={item} {...lviProps} />;
                            case DOCUMENT_TYPE.BOOK_INDEX_PAGE:
                                if(isPhy) return <BookIndexListViewItem key={index} item={item} {...lviProps} />;
                                return <GenericListViewItem key={index} item={item} {...lviProps} />;
                            case SEARCH_RESULT_TYPE.BOOK_DETAIL_PAGE:
                                if(isPhy) return <BookDetailListViewItem key={index} item={item} {...lviProps} />;
                                return <GenericListViewItem key={index} item={item} {...lviProps} />;
                            case "custom":
                                return <CustomListViewItem key={index} item={item} {...lviProps} />;
                            default:
                                return failedToRender(item);
                        }
                    });
                } 
                case "gameboard": {
                    const lviProps = {...rest, alviType: "gameboard" as const, alviLayout: "card" as const};
                    return items.map((item, index) => {
                        switch (item.type) {
                            case SEARCH_RESULT_TYPE.GAMEBOARD:
                                return <QuestionDeckListViewItem key={index} item={item} {...lviProps} />;
                            default:
                                return failedToRender(item);
                        }
                    });
                }
                case "quiz": {
                    const lviProps = {...rest, alviType: "quiz" as const, alviLayout: "card" as const};
                    return items.map((item, index) => {
                        switch (item.type) {
                            case (DOCUMENT_TYPE.QUIZ):
                                return <QuizListViewItem key={index} item={item} {...lviProps} />;
                            default:
                                return failedToRender(item);
                        }
                    });
                }
                case "builder": {
                    const lviProps = {...rest, alviType: "builder" as const, alviLayout: "card" as const};
                    return items.map((item, index) => {
                        switch (item.type) {
                            case (DOCUMENT_TYPE.QUESTION):
                                return <BuilderListViewItem key={index} index={index} item={item} {...lviProps}  />;
                            default:
                                return failedToRender(item);
                        }
                    });
                }
                default:
                    return null;
            }
        })()}
    </ListGroup>;
};
