import {Button, Container, Row} from "reactstrap";
import {NewsCard} from "../elements/cards/NewsCard";
import React, {useEffect, useState} from "react";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import {MetaDescription} from "../elements/MetaDescription";
import {useGetNewsPodListQuery} from "../../state";
import {ShowLoadingQuery} from "../handlers/ShowLoadingQuery";
import {NEWS_PODS_PER_PAGE} from "../../services";
import {IsaacPodDTO} from "../../../IsaacApiTypes";
import {PageFragment} from "../elements/PageFragment";
import {RenderNothing} from "../elements/RenderNothing";
import { useTranslation } from "react-i18next";

type AdaPodType = "projects" | "missions";

interface AdaPodListProps {
    podType: AdaPodType;
}

export const AdaPodList = ({podType}: AdaPodListProps) => {
    const { t } = useTranslation();

    const keys = {
        projects: {
            title: t("ada:title.projects"),
            metaDescription: t("ada:projects.metaDescription"),
            emptyState: t("ada:projects.emptyState"),
            errorTitle: t("ada:projects.errorTitle"),
            loadMoreButton: t("ada:projects.loadMoreButton"),
            podsTag: "projects_pods",
            fragmentId: "projects_help",
        },
        missions: {
            title: t("ada:title.missions"),
            metaDescription: t("ada:missions.metaDescription"),
            emptyState: t("ada:missions.emptyState"),
            errorTitle: t("ada:missions.errorTitle"),
            loadMoreButton: t("ada:missions.loadMoreButton"),
            podsTag: "missions_pods",
            fragmentId: "missions_help",
        },
    }[podType];

    const [page, setPage] = useState(0);
    const [allPods, setAllPods] = useState([] as IsaacPodDTO[]); // each query fetches a new page; this acts as a cache for all the pods fetched so far
    const [disableLoadMore, setDisableLoadMore] = useState(false);

    const podsQuery = useGetNewsPodListQuery({subject: keys.podsTag, startIndex: page * NEWS_PODS_PER_PAGE});

    useEffect(() => {
        let cancelled = false; // prevents multiple additions to list on unmount/remount (from e.g. strict mode)

        void podsQuery.refetch().then((value) => {
            if (!cancelled && value.status === "fulfilled" && value.data !== undefined) {
                setAllPods(n => n.concat((value.data as IsaacPodDTO[]).slice(0, NEWS_PODS_PER_PAGE)));
                if (value.data.length < NEWS_PODS_PER_PAGE) {
                    setDisableLoadMore(true);
                }
            }
        });

        return () => {
            cancelled = true;
        };
    // eslint-disable-next-line @eslint-react/exhaustive-deps
    }, [page]);

    return <Container>
        <TitleAndBreadcrumb currentPageTitle={keys.title} />
        <MetaDescription description={keys.metaDescription} />
        <PageFragment fragmentId={keys.fragmentId} ifNotFound={RenderNothing} />
        {allPods.length === 0 ?
            <ShowLoadingQuery
                query={podsQuery}
                thenRender={() => <div className="w-100 text-start h4 mb-5">{keys.emptyState}</div>}
                defaultErrorTitle={keys.errorTitle}
            /> :
            <>
                <Row className="d-flex flex-row card-deck row-cols-1 row-cols-md-2 row-cols-lg-3 justify-content-between my-3">
                    {allPods.map(n => <NewsCard key={n.id} newsItem={n} showTitle />)}
                </Row>
                <div className="w-100 d-flex justify-content-center mb-7">
                    <Button className={"mt-3"} color="solid" disabled={disableLoadMore} onClick={() => setPage(p => p + 1)}>{keys.loadMoreButton}</Button>
                </div>
            </>
        }
    </Container>;
};
