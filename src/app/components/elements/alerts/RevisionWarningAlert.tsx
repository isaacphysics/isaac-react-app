import React from "react";
import {AppState, selectors, useAppSelector} from "../../../state";
import {RenderNothing} from "../RenderNothing";
import { Alert } from "reactstrap";
import { siteSpecific } from "../../../services";
import { Link } from "react-router-dom";
import { useLinkableSetting } from "../../../services/linkableSetting";

export function RevisionWarningAlert() {
    const {setLinkedSetting} = useLinkableSetting();

    const hideAttempts: boolean = useAppSelector(
        (state: AppState) => state?.userPreferences?.DISPLAY_SETTING?.HIDE_QUESTION_ATTEMPTS
    ) ?? false;
    const hiddenAttempts: boolean = useAppSelector(selectors.questions.anyQuestionHidden);
    const mostRecentAttemptDate = useAppSelector(selectors.questions.getMostRecentCorrectAttemptDate);

    if (hideAttempts && hiddenAttempts) {
        const timespan = !mostRecentAttemptDate 
            ? undefined 
            : mostRecentAttemptDate < new Date(new Date().setFullYear(new Date().getFullYear() - 1)) 
                ? "more than 1 year ago" 
                : mostRecentAttemptDate < new Date(new Date().setMonth(new Date().getMonth() - 1)) 
                    ? "in the last 12 months" 
                    : mostRecentAttemptDate < new Date(new Date().setDate(new Date().getDate() - 7)) 
                        ? "in the last month" 
                        : "in the last week";

        return <Alert color="warning" className={"no-print"}>
            <span>You are currently in <Link to={siteSpecific("/account#preferences", "/account#betafeatures")} onClick={() => setLinkedSetting("hide-previous-q-attempts-feature")}>revision mode</Link> which hides your previous attempts.</span>
            {timespan && <>
                <br/><br/><span>You answered this question correctly {timespan}.</span>
            </>}
        </Alert>;
    } else {
        return RenderNothing;
    }
}
