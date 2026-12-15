import classNames from "classnames";
import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { GameboardItem, IsaacWildcard } from "../../../../IsaacApiTypes";
import { addUrlParams, getBaseUrl, getLockedGatedIds, isAppLink, PATHS } from "../../../services";
import { selectors, useAppSelector } from "../../../state";
import { ExternalLink } from "../ExternalLink";
import { NavigationSidebar } from "../layout/SidebarLayout";
import { Markup } from "../markup";
import { QuestionLink, CompletionKey, BackToBookButton } from "./SidebarElements";
import { Trans } from "react-i18next";

interface GameboardContentSidebarProps {
    id: string;
    title: string;
    questions: GameboardItem[];
    wildCard?: IsaacWildcard;
    currentContentId?: string;
    linkedBookSection?: string[];
}

export const GameboardContentSidebar = (props: GameboardContentSidebarProps) => {
    // For questions in the context of a gameboard
    const {id, title, questions, wildCard, currentContentId, linkedBookSection} = props;
    const hasLinkedBookSection = linkedBookSection && linkedBookSection[0] && linkedBookSection[1];
    const linkedBookUrlParams = hasLinkedBookSection ? `?book=${encodeURIComponent(linkedBookSection[0])}&section=${encodeURIComponent(linkedBookSection[1])}` : "";
    const user = useAppSelector(selectors.user.orNull);
    const lockedIds = getLockedGatedIds(user, questions ?? []);

    const wildCardContents = useMemo(() => {
        if (!wildCard?.url) return null;

        const isExternal = !isAppLink(wildCard.url);
        const externalUrl = isExternal && wildCard.url?.replace(/^https?:\/\//, '').split('/')[0];

        return <>
            <i className="icon icon-concept-thick ms-2"/>
            <div className="d-flex flex-column w-100 overflow-hidden">
                <span className="hover-underline link-title"><Markup encoding="latex">{wildCard?.title}</Markup></span>
                <span className="text-muted small text-overflow-ellipsis">
                    {isExternal
                        ? <><Trans i18nKey="sci:gameboard.sidebar.externalLink" components={{ em: <em /> }} values={{ externalUrl }} /></>
                        : wildCard.description ?? wildCard.subtitle
                    }
                </span>
            </div>
        </>;
    }, [wildCard]);

    return <NavigationSidebar>
        {hasLinkedBookSection && <BackToBookButton linkedBookSection={linkedBookSection} className="w-100"/>}
        <div className="section-divider"/>
        <Link className="mb-3 text-decoration-none h5" to={`${PATHS.GAMEBOARD}${linkedBookUrlParams}#${id}`}>
            Question deck: {title}
        </Link>
        <ul>
            {wildCard && wildCard.url && <li className={classNames("board-sidebar-content", {"selected-content": getBaseUrl(wildCard.url) === window.location.pathname})}>
                {isAppLink(wildCard.url)
                    ? <Link className="py-2" to={addUrlParams(wildCard.url, `?board=${id}${linkedBookUrlParams.replace("?", "&")}`)}>{wildCardContents}</Link>
                    : <ExternalLink className="py-2" href={wildCard.url}>{wildCardContents}</ExternalLink>
                }
            </li>}
            {questions?.map(q => <li key={q.id}><QuestionLink question={q} gameboardId={id} linkedBookSection={linkedBookSection} locked={lockedIds.includes(q.id as string)} className={classNames("board-sidebar-content", {"selected-content": q.id === currentContentId})}/></li>)}
        </ul>
        <div className="section-divider"/>
        <CompletionKey/>
    </NavigationSidebar>;
};
