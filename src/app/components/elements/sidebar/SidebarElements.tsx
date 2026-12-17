import classNames from "classnames";
import React, { useState, useEffect, ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { ContentSummaryDTO, GameboardItem, CompletionState } from "../../../../IsaacApiTypes";
import { TAG_LEVEL, tags, SUBJECT_SPECIFIC_CHILDREN_MAP, isDefined, filterAudienceViewsByProperties, determineAudienceViews, AUDIENCE_DISPLAY_FIELDS, getThemeFromContextAndTags, DOCUMENT_TYPE } from "../../../services";
import { useAppSelector, selectors, useAppDispatch, logAction } from "../../../state";
import { StyledCheckbox } from "../inputs/StyledCheckbox";
import { StyledTabPicker } from "../inputs/StyledTabPicker";
import { Markup } from "../markup";
import { StageAndDifficultySummaryIcons } from "../StageAndDifficultySummaryIcons";
import { Tag } from "../../../../IsaacAppTypes";
import { AffixButton } from "../AffixButton";
import { Spacer } from "../Spacer";
import { useTranslation } from "react-i18next";
import { Badge } from "reactstrap";

export const KeyItem = (props: React.HTMLAttributes<HTMLSpanElement> & {icon: string, text: string}) => {
    const { icon, text, ...rest } = props;
    return <li {...rest} className={classNames(rest.className, "d-flex align-items-center pt-2")}>
        <i className={`icon icon-raw icon-${icon} icon-inline me-2`} />
        {text}
    </li>;
};

export const CompletionKey = () => {
    const { t } = useTranslation();
    return <div className="d-flex flex-column sidebar-key">
        {t("sci:sidebar.completionKey.title")}
        <ul>
            <KeyItem icon="not-started" text={t("common:status.notStarted")}/>
            <KeyItem icon="in-progress" text={t("sci:status.inProgress")}/>
            <KeyItem icon="attempted" text={t("sci:status.allAttemptedWithErrors")}/>
            <KeyItem icon="correct" text={t("sci:sidebar.completionKey.allCorrect")}/>
        </ul>
    </div>;
};

interface FilterCheckboxProps extends React.HTMLAttributes<HTMLElement> {
    tag: Tag;
    conceptFilters: Tag[];
    setConceptFilters: React.Dispatch<React.SetStateAction<Tag[]>>;
    tagCounts?: Record<string, number>;
    incompatibleTags?: Tag[]; // tags that are removed when this tag is added
    dependentTags?: Tag[]; // tags that are removed when this tag is removed
    baseTag?: Tag; // tag to add when all tags are removed
    partial?: boolean; // if true, the checkbox can be partially selected
    partiallySelected?: boolean;
    checkboxStyle?: "tab" | "button";
    bsSize?: "sm" | "lg";
}

export const FilterCheckbox = (props : FilterCheckboxProps) => {
    const {tag, conceptFilters, setConceptFilters, tagCounts, checkboxStyle, incompatibleTags, dependentTags, baseTag, partial, partiallySelected, ...rest} = props;
    const [checked, setChecked] = useState(conceptFilters.includes(tag));
    const pageContext = useAppSelector(selectors.pageContext.context);

    useEffect(() => {
        setChecked(conceptFilters.includes(tag));
    }, [conceptFilters, tag]);

    const handleCheckboxChange = (checked: boolean) => {
        // Reselect base tag if all children are deselected
        const siblingTags = tag.type === TAG_LEVEL.field && tag.parent ? tags.getChildren(tag.parent).filter(t => t !== tag) : [];
        const reselectBaseTag = baseTag?.id === tag.parent && siblingTags.every(t => !conceptFilters.includes(t));

        const newConceptFilters = checked
            ? [...conceptFilters.filter(c => !incompatibleTags?.includes(c)), ...(!partiallySelected ? [tag] : [])]
            : [...conceptFilters.filter(c => ![tag, ...(dependentTags ?? [])].includes(c)), ...(reselectBaseTag && baseTag ? [baseTag] : [])];
        setConceptFilters(newConceptFilters.length > 0 ? [...new Set(newConceptFilters)] : (baseTag ? [baseTag] : []));
    };

    return <>
        {pageContext?.subject && pageContext?.stage?.length === 1 && SUBJECT_SPECIFIC_CHILDREN_MAP[pageContext.subject][pageContext.stage[0]]?.includes(tag.id) && <div>
            <p className="text-muted small mb-0 mt-1">
                {tag.parent?.toUpperCase()}
            </p>
        </div>}
        {checkboxStyle === "button"
            ? <StyledCheckbox {...rest} id={tag.id} checked={checked}
                onChange={(e: ChangeEvent<HTMLInputElement>) => handleCheckboxChange(e.target.checked)}
                label={<span>{tag.title} {tagCounts && isDefined(tagCounts[tag.id]) && <span className="text-muted">({tagCounts[tag.id]})</span>}</span>}
                partial={partial}
            />
            : <StyledTabPicker className={rest.className} id={tag.id} checked={checked}
                onChange={(e: ChangeEvent<HTMLInputElement>) => handleCheckboxChange(e.target.checked)}
                checkboxTitle={tag.title} count={tagCounts && isDefined(tagCounts[tag.id]) ? tagCounts[tag.id] : undefined}
            />
        }
    </>;
};

export const AllFiltersCheckbox = (props: Omit<FilterCheckboxProps, "tag"> & {forceEnabled?: boolean}) => {
    const { t } = useTranslation();
    const { conceptFilters, setConceptFilters, tagCounts, baseTag, forceEnabled, className } = props;
    const [previousFilters, setPreviousFilters] = useState<Tag[]>([]);
    const pageContext = useAppSelector(selectors.pageContext.context);

    return <StyledTabPicker
        id="all" checked={forceEnabled || !conceptFilters.length}
        checkboxTitle={t("common:label.all")}
        className={className}
        count={tagCounts &&
            (baseTag
                ? tagCounts[baseTag.id] + (pageContext?.subject && pageContext?.stage?.length === 1
                    ? SUBJECT_SPECIFIC_CHILDREN_MAP[pageContext?.subject][pageContext?.stage[0]]?.reduce((partialSum, tag) => partialSum + tagCounts[tag], 0) ?? 0
                    : 0)
                : Object.values(tagCounts).reduce((a, b) => a + b, 0)
            )
        }
        onChange={(e) => {
            if (forceEnabled) {
                setConceptFilters([]);
                return;
            }
            if (e.target.checked) {
                setPreviousFilters(conceptFilters);
                setConceptFilters([]);
            } else {
                setConceptFilters(previousFilters);
            }
        }}
    />;
};

export function getEventDetails(contentSummary: ContentSummaryDTO, parentPageType: "concept" | "question" | "page", parentPageId?: string) {
    const eventDetails: {
        type?: "VIEW_RELATED_CONCEPT" | "VIEW_RELATED_QUESTION" | "VIEW_RELATED_PAGE";
        relatedConceptId?: string; conceptId?: string;
        relatedQuestionId?: string; questionId?: string;
        relatedPageId?: string; pageId?: string;
    } = {};

    // Where are we linking to?
    switch (contentSummary.type as DOCUMENT_TYPE) {
        case DOCUMENT_TYPE.CONCEPT:
            eventDetails.type = "VIEW_RELATED_CONCEPT";
            eventDetails.relatedConceptId = contentSummary.id;
            break;
        case DOCUMENT_TYPE.QUESTION:
        case DOCUMENT_TYPE.FAST_TRACK_QUESTION:
            eventDetails.type = "VIEW_RELATED_QUESTION";
            eventDetails.relatedQuestionId = contentSummary.id;
            break;
        case DOCUMENT_TYPE.GENERIC:
            eventDetails.type = "VIEW_RELATED_PAGE";
            eventDetails.relatedPageId = contentSummary.id;
    }
    // Where have we linked from?
    switch (parentPageType) {
        case "concept":
            eventDetails.conceptId = parentPageId;
            break;
        case "question":
            eventDetails.questionId = parentPageId;
            break;
        case "page":
            eventDetails.pageId = parentPageId;
    }
    return eventDetails;
}

interface QuestionLinkProps {
    question: ContentSummaryDTO | GameboardItem;
    gameboardId?: string;
    parentPageType?: "concept" | "question" | "page";
    parentPageId?: string;
    linkedBookSection?: string[];
    locked?: boolean;
}

export const QuestionLink = (props: React.HTMLAttributes<HTMLLIElement> & QuestionLinkProps) => {
    const { question, gameboardId, linkedBookSection, parentPageType, parentPageId, locked, ...rest } = props;
    const subject = useAppSelector(selectors.pageContext.subject);
    const audienceFields = filterAudienceViewsByProperties(determineAudienceViews(question.audience), AUDIENCE_DISPLAY_FIELDS);
    const boardUrlParams = isDefined(gameboardId) ? `?board=${gameboardId}` : "";
    const hasLinkedBookSection = linkedBookSection && linkedBookSection[0] && linkedBookSection[1];
    const linkedBookUrlParams = hasLinkedBookSection ? `${isDefined(gameboardId) ? "&" : "?"}book=${encodeURIComponent(linkedBookSection[0])}&section=${encodeURIComponent(linkedBookSection[1])}` : "";
    const link = `/questions/${question.id}${boardUrlParams}${linkedBookUrlParams}`;
    const dispatch = useAppDispatch();

    const progressIcon = question.state && (question.state === CompletionState.ALL_CORRECT
        ? "icon icon-raw icon-correct"
        : [CompletionState.ALL_INCORRECT, CompletionState.ALL_ATTEMPTED].includes(question.state)
            ? "icon icon-raw icon-attempted"
            : question.state === CompletionState.IN_PROGRESS
                ? "icon icon-raw icon-in-progress"
                : "icon icon-raw icon-not-started");

    const title = <div className="d-flex flex-column w-100">
        <span className={classNames("link-title", {"hover-underline": !locked})}><Markup encoding="latex">{question.title}</Markup></span>
        <StageAndDifficultySummaryIcons iconClassName="me-4 pe-2" audienceViews={audienceFields}/>
    </div>;

    return <li key={question.id} {...rest} data-bs-theme={getThemeFromContextAndTags(subject, question.tags ?? [])}>
        {locked
            // Not a link
            ? <div className="locked py-2 text-muted">
                <i className="icon icon-raw icon-locked ms-2" style={{minWidth: "16px"}} role="img" aria-label="Locked"/>
                {title}
            </div>
            : <Link to={link} className="py-2" {... !isDefined(gameboardId) && isDefined(parentPageType) && isDefined(parentPageId) ? {onClick:
                async () => await dispatch(logAction(getEventDetails(question, parentPageType, parentPageId)))
            } : {}}>
                {(isDefined(gameboardId) || question.state !== CompletionState.NOT_ATTEMPTED)
                    ? <i className={classNames(progressIcon, {"ms-2": isDefined(gameboardId)})} style={{minWidth: "16px"}}/>
                    : <i className="icon icon-question-thick"/>
                }
                {title}
            </Link>
        }
    </li>;
};

export const Pill = ({ title, theme }: {title: string, theme?: string}) =>
    <Badge className="rounded-pill me-1" color="theme" data-bs-theme={theme}>
        {title}
    </Badge>;

interface BackToBookButtonProps extends React.HTMLAttributes<HTMLElement> {
    linkedBookSection: string[];
}

export const BackToBookButton = (props: BackToBookButtonProps) => {
    const { t } = useTranslation();
    const { linkedBookSection, ...rest } = props;
    const bookId = linkedBookSection[0];
    const sectionId = linkedBookSection[1];
    const path = `/books/${bookId}/${sectionId}`;
    return <AffixButton
        {...rest}
        tag={Link}
        to={path}
        affix={{
            affix: "icon-arrow-left",
            position: "prefix",
            type: "icon",
            affixClassName: "icon-inline me-2"
        }}>
        {t("sci:sidebar.backToBook.button")}
        <Spacer />
    </AffixButton>;
};
