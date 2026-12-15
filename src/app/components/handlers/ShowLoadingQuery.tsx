import React from "react";
import {FetchBaseQueryError} from "@reduxjs/toolkit/query";
import {SerializedError} from "@reduxjs/toolkit";
import {IsaacSpinner} from "./IsaacSpinner";
import {isDefined, isFound, NO_CONTENT, NOT_FOUND, SITE_TITLE, WEBMASTER_EMAIL} from "../../services";
import {getRTKQueryErrorMessage} from "../../state";
import {Alert} from "reactstrap";
import {NOT_FOUND_TYPE} from "../../../IsaacAppTypes";
import { useTranslation } from "react-i18next";
import i18next from "i18next";

export const LoadingPlaceholder = () => <div className="w-100 text-center pb-2">
    <div aria-hidden="true" className="pt-7 h2">{i18next.t("common:status.loading")}</div>
    <IsaacSpinner />
</div>;

export const DefaultQueryError = ({error, title}: {error?: FetchBaseQueryError | SerializedError, title: string}) => {
    const { t } = useTranslation();
    const errorDetails = getRTKQueryErrorMessage(error);
    return <Alert color={"warning"} className={"my-2"}>
        {title ?? t("common:clientError.defaultTitle")}: {window.navigator.onLine ? errorDetails.message : t("common:clientError.offlineWarning")}
        {errorDetails.status ? <><br/>{t("common:clientError.statusCode", { statusCode: errorDetails.status })}</> : ""}
        <br/>
        You may want to{!window.navigator.onLine && " check your internet connection,"} refresh the page, or <a href={`mailto:${WEBMASTER_EMAIL}`}>email</a> us if
        this continues to happen.
        Please include in your email the name and email associated with this{" "}
        {SITE_TITLE} account, alongside the details of the error given above.
    </Alert>;
};

interface ShowLoadingQueryInfo<T> {
    data?: T | NOT_FOUND_TYPE;
    isLoading: boolean;
    isFetching: boolean;
    isUninitialized: boolean;
    isError: boolean;
    error?: FetchBaseQueryError | SerializedError;
}
// The Error and loading data of the first query take precedence over the second one
export function combineQueries<T, R, S>(firstQuery: ShowLoadingQueryInfo<T>, secondQuery: ShowLoadingQueryInfo<R>, combineResult: (firstQueryResult: NonNullable<T>, secondQueryResult: NonNullable<R>) => NonNullable<S>): ShowLoadingQueryInfo<S> {
    return {
        data: isFound<T>(firstQuery.data) && isFound<R>(secondQuery.data) ? combineResult(firstQuery.data, secondQuery.data) : undefined,
        isLoading: firstQuery.isLoading || secondQuery.isLoading,
        isFetching: firstQuery.isFetching || secondQuery.isFetching,
        isUninitialized: firstQuery.isUninitialized || secondQuery.isUninitialized,
        isError: firstQuery.isError || secondQuery.isError,
        error: firstQuery.error ?? secondQuery.error,
    };
}
// Replaces a query's `data` with its `currentData`, which is reset whenever the query arg changes.
// Use with `maintainOnRefetch` to keep showing data while refetching for the same arg, but show the placeholder 
// (rather than the previous arg's stale data) when the arg changes.
export const withCurrentData = <Q extends {currentData?: unknown}>(query: Q): Omit<Q, "data"> & {data: Q["currentData"]} => ({...query, data: query.currentData});
// Convenience function to get both results out of a combine query
export const pairResults = <T, R>(first: T, second: R): [T, R] => [first, second];
// Convenience function to discard the results of a combine query. Result value must be truthy so the combined query is
// considered "successful"
export const discardResults = (): true => true;

interface ShowLoadingQueryBaseProps<T> {
    placeholder?: JSX.Element | JSX.Element[];
    uninitializedPlaceholder?: JSX.Element | JSX.Element[];
    query: ShowLoadingQueryInfo<T>;
    ifNotFound?: JSX.Element | JSX.Element[];
    maintainOnRefetch?: boolean;
}
type ShowLoadingQueryErrorProps<T> = ShowLoadingQueryBaseProps<T> & ({
    ifError: (error?: FetchBaseQueryError | SerializedError) => JSX.Element | JSX.Element[];
    defaultErrorTitle?: undefined;
} | {
    ifError?: undefined;
    defaultErrorTitle: string;
});
type ShowLoadingQueryProps<T> = ShowLoadingQueryErrorProps<T> & ({
    thenRender: (t: NonNullable<T>, stale?: boolean) => JSX.Element | JSX.Element[];
    children?: undefined;
} | {
    thenRender?: undefined;
    children: React.ReactNode;
});
// A flexible way of displaying whether a RTKQ query is loading or errored. You can give as props:
//  - Either: `children` or `thenRender` (a function that takes the query data and returns a React element)
//  - Either: `defaultErrorTitle` (the title for the default error component) or `ifError` (a function that takes the query error and produces a React element)
//  - `placeholder` (React element to show while loading)
//  - `maintainOnRefetch` (boolean indicating whether to keep showing the current data while refetching. use second parameter of `thenRender` to modify render tree accordingly)
//  - `query` (the object returned by a RTKQ useQuery hook)
export function ShowLoadingQuery<T>({query, thenRender, children, placeholder, uninitializedPlaceholder, ifError, ifNotFound, defaultErrorTitle, maintainOnRefetch}: ShowLoadingQueryProps<T>) {
    const {data, isLoading, isFetching, isUninitialized, isError, error} = query;
    const renderError = () => ifError ? <>{ifError(error)}</> : <DefaultQueryError error={error} title={defaultErrorTitle}/>;
    if (isError && error) {
        return "status" in error && typeof error.status === "number" && [NOT_FOUND, NO_CONTENT].includes(error.status) && ifNotFound ? <>{ifNotFound}</> : renderError();
    }

    const isStale = (isLoading || isFetching) && isFound<T>(data);
    const showPlaceholder = (isLoading || isFetching) && (!maintainOnRefetch || !isDefined(data));

    if (isUninitialized) {
        return uninitializedPlaceholder ? <>{uninitializedPlaceholder}</> : null;
    }

    if (showPlaceholder) {
        return placeholder ? <>{placeholder}</> : <LoadingPlaceholder />;
    }
    return isDefined(data)
        ? (isFound<T>(data) ? <>{thenRender ? thenRender(data, isStale) : children}</> : (ifNotFound ? <>{ifNotFound}</> : renderError()))
        : renderError();
}
