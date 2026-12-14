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

interface AdaPodListProps {
    podsTag: string;
    fragmentId: string;
    pageTitle: string;
    itemName: string; // plural to use in text, e.g. "projects"
    notFoundMessage?: string; // optional override for message to show if no pods found
}

export const AdaPodList = ({podsTag, fragmentId, pageTitle, itemName, notFoundMessage}: AdaPodListProps) => {
    const { t } = useTranslation();
    const [page, setPage] = useState(0);
    const [allPods, setAllPods] = useState([] as IsaacPodDTO[]); // each query fetches a new page; this acts as a cache for all the pods fetched so far
    const [disableLoadMore, setDisableLoadMore] = useState(false);

    const podsQuery = useGetNewsPodListQuery({subject: podsTag, startIndex: page * NEWS_PODS_PER_PAGE});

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

    const metaDescription = `Browse the list of ${itemName} available on Ada Computer Science.`;

    return <Container>
        <TitleAndBreadcrumb currentPageTitle={pageTitle} />
        <MetaDescription description={metaDescription} />
        <PageFragment fragmentId={fragmentId} ifNotFound={RenderNothing} />
        {allPods.length === 0 ?
            <ShowLoadingQuery
                query={podsQuery}
                thenRender={() => <div className="w-100 text-start h4 mb-5">{notFoundMessage ?? `No ${itemName} to display...`}</div>}
                defaultErrorTitle={`Error fetching ${itemName}`}
            /> :
            <>
                <Row className="d-flex flex-row card-deck row-cols-1 row-cols-md-2 row-cols-lg-3 justify-content-between my-3">
                    {allPods.map(n => <NewsCard key={n.id} newsItem={n} showTitle />)}
                </Row>
                <div className="w-100 d-flex justify-content-center mb-7">
                    <Button className={"mt-3"} color="solid" disabled={disableLoadMore} onClick={() => setPage(p => p + 1)}>Load more {itemName}</Button>
                </div>
            </>
        }
    </Container>;
};
