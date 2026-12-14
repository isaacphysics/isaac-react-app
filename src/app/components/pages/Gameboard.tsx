import React, {useEffect} from "react";
import {
    closeActiveModal,
    logAction,
    saveGameboard,
    selectors,
    useAppDispatch,
    useAppSelector,
    useGetGameboardByIdQuery,
    useGetMyAssignmentsQuery
} from "../../state";
import {Link} from "react-router-dom";
import {Button, Col, Container, Row} from "reactstrap";
import {ContentSummaryDTO, GameboardDTO} from "../../../IsaacApiTypes";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import {
    convertGameboardItemToContentSummary,
    getLockedGatedIds,
    getThemeFromTags,
    isAda,
    isDefined,
    isFound,
    isTeacherPending,
    isPhy,
    isTutorOrAbove,
    PATHS,
    SEARCH_RESULT_TYPE,
    showWildcard,
    siteSpecific,
    isStudent,
    persistence,
    KEY
} from "../../services";
import {Navigate, useLocation, useSearchParams} from "react-router";
import classNames from "classnames";
import {skipToken} from "@reduxjs/toolkit/query";
import {LoadingPlaceholder, ShowLoadingQuery} from "../handlers/ShowLoadingQuery";
import {PageMetadata} from "../elements/PageMetadata";
import {ListView} from "../elements/list-groups/ListView";
import { GameboardSidebar } from "../elements/sidebar/GameboardSidebar";
import { SupersededDeprecatedBoardContentWarning } from "../navigation/SupersededDeprecatedWarning";
import { PageContainer } from "../elements/layout/PageContainer";
import { SaveBoardButton } from "../elements/SaveBoardButton";
import { useSetAssignment } from "../../services/setAssignment";
import { useTranslation } from "react-i18next";

export const Gameboard = () => {
    const { t } = useTranslation();
    const location = useLocation();
    const gameboardId = location.hash ? location.hash.slice(1) : null;
    const gameboardQuery = useGetGameboardByIdQuery(gameboardId || skipToken);
    const { data: gameboard } = gameboardQuery;
    const user = useAppSelector(selectors.user.orNull);
    const queryArg = user?.loggedIn && !isTeacherPending(user) ? undefined : skipToken;
    const {data: assignments} = useGetMyAssignmentsQuery(queryArg, {refetchOnMountOrArgChange: true, refetchOnReconnect: true});
    const thisGameboardAssignments = isDefined(gameboardId) && isDefined(assignments) && isFound(assignments) && (assignments.filter(a => a.gameboardId?.includes(gameboardId))) || undefined;

    const urlParams = new URLSearchParams(location.search);
    const linkedBookSection = [urlParams.get("book") ?? "", urlParams.get("section") ?? ""];
    const hasLinkedBookSection = linkedBookSection[0] && linkedBookSection[1];
    const linkedBookSectionUrlParams = hasLinkedBookSection ? `?book=${encodeURIComponent(linkedBookSection[0])}&section=${encodeURIComponent(linkedBookSection[1])}` : "";

    const questionThemes = gameboard?.contents?.map(q => getThemeFromTags(q.tags)).filter((v, i, a) => a.indexOf(v) === i);
    const singleSubject = questionThemes?.length === 1 ? questionThemes[0] : undefined;

    const notFoundComponent = <>
        <TitleAndBreadcrumb
            breadcrumbTitleOverride={t("site:gameboard.notFound.breadcrumb")}
            currentPageTitle={t("site:gameboard.notFound.title")}
            icon={{type: "icon", icon: "icon-error"}}
        />
        <div className="my-4 h3">
            {t("site:gameboard.notFound.error")}{" "}<code>{gameboardId}</code>{"."}
        </div>
    </>;

    return !gameboardId
        ? <Navigate to={PATHS.QUESTION_FINDER} />
        : <ShowLoadingQuery
            query={gameboardQuery}
            defaultErrorTitle={t("site:gameboard.error.fetchError", { boardId: gameboardId })}
            ifNotFound={notFoundComponent}
            maintainOnRefetch
            placeholder={<Container><LoadingPlaceholder /></Container>}
            thenRender={(gameboard) => {
                return <PageContainer className="mb-7" data-bs-theme={singleSubject}
                    pageTitle={
                        <TitleAndBreadcrumb
                            currentPageTitle={gameboard && gameboard.title || t("site:gameboard.title.fallback")} icon={{type: "icon", icon: "icon-question-deck"}}
                            intermediateCrumbs={isPhy && thisGameboardAssignments && thisGameboardAssignments.length ? [{title: t("common:label.assignments"), to: "/assignments"}] : []}
                        />
                    }
                    sidebar={siteSpecific(
                        <GameboardSidebar gameboard={gameboard} assignments={thisGameboardAssignments} linkedBookSection={linkedBookSection} hideButton />,
                        undefined
                    )}
                >
                    <PageMetadata title={gameboard.title} showSidebarButton sidebarButtonText={t("common:button.details")}
                        additionalActionButtons={
                            // hide for Ada students, who have no *accessible* page to see saved quizzes
                            !(isAda && isStudent(user)) && <SaveBoardButton 
                                board={gameboard} 
                                color={siteSpecific("tint", "solid")} 
                                data-bs-theme="neutral"
                            />
                        }
                    />
                    <SupersededDeprecatedBoardContentWarning gameboard={gameboard} />
                            
                    <GameboardContents gameboard={gameboard} linkedBookSectionUrlParams={linkedBookSectionUrlParams}/>
                </PageContainer>;
            }}
        />;
};

interface GameboardContentsProps {
    gameboard: GameboardDTO;
    linkedBookSectionUrlParams?: string;
}

export const GameboardContents = ({gameboard, linkedBookSectionUrlParams}: GameboardContentsProps) => {
    const { t } = useTranslation();
    const dispatch = useAppDispatch();
    const {openAssignModal} = useSetAssignment(gameboard);
    const user = useAppSelector(selectors.user.orNull);
    const contentSummary: ContentSummaryDTO[] = gameboard?.contents?.map(q => { return {...convertGameboardItemToContentSummary(q), state: q.state}; }) || [];
    const wildCard: ContentSummaryDTO = {...gameboard?.wildCard, type: SEARCH_RESULT_TYPE.SHORTCUT, tags: [], className: "wildcard-list-view"} as ContentSummaryDTO;
    const displayQuestions = (gameboard?.wildCard && gameboard && showWildcard(gameboard)) ? [wildCard, ...contentSummary] : contentSummary;

    const lockedIds = getLockedGatedIds(user, contentSummary);

    const [searchParams] = useSearchParams();

    useEffect(() => {
        if (isTutorOrAbove(user) && searchParams.get("set") === "1") {
            openAssignModal();
        }
        return () => {void dispatch(closeActiveModal());};
    }, [searchParams, openAssignModal, dispatch, user]);

    // Only log a gameboard view when we have a gameboard loaded:
    useEffect(() => {
        if (isDefined(gameboard) && isFound(gameboard)) {
            void dispatch(logAction({type: "VIEW_GAMEBOARD_BY_ID", gameboardId: gameboard.id}));
        }
    }, [dispatch, gameboard]);

    return <>
        <ListView type="item" items={displayQuestions} linkedBoardId={gameboard.id} linkedBookSection={linkedBookSectionUrlParams} lockedIds={lockedIds} className={classNames("mt-3", {"col col-lg-10 offset-lg-1": isAda})} hasCaret={isAda}/>
        {user && (isTutorOrAbove(user)
            ? <Row>
                <Col xs={{size: 10, offset: 1}} sm={{size: 8, offset: 2}} md={{size: 6, offset: 0}} lg={{size: 4, offset: 2}} xl={{size: 3, offset: 2}} className="mt-4">
                    <Button onClick={openAssignModal} color="keyline" block>
                        {t("common:button.setAsAssignment")}
                    </Button>
                </Col>
                <Col xs={{size: 10, offset: 1}} sm={{size: 8, offset: 2}} md={{size: 6, offset: 0}} lg={4} xl={{size: 3, offset: 2}} className="mt-4">
                    <Button tag={Link} to={{pathname: PATHS.GAMEBOARD_BUILDER, search: `?base=${gameboard.id}`}} color="keyline" block>
                        {t("common:button.duplicateAndEdit")}
                    </Button>
                </Col>
            </Row>
            : gameboard && !gameboard.savedToCurrentUser && <Row>
                <Col className="mt-4" sm={{size: 8, offset: 2}} md={{size: 4, offset: 4}}>
                    {user.loggedIn
                        ? <Button color="keyline" block onClick={() => {
                            void dispatch(saveGameboard({
                                boardId: gameboard.id ?? "",
                                user,
                            }));
                        }}>
                            {t("site:gameboard.actions.save")}
                        </Button>
                        : <Button color="keyline" block tag={Link} to={"/login"} onClick={() => {
                            persistence.save(KEY.AFTER_AUTH_PATH, location.pathname + location.search + location.hash);
                        }}>
                            {t("site:gameboard.actions.saveLogin")}
                        </Button>
                    }
                </Col>
            </Row>
        )}
    </>;
};
