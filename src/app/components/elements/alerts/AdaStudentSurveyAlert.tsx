import React from "react";
import { Alert, Button } from "reactstrap";
import { useTranslation } from "react-i18next";
import { isAda, isStudent } from "../../../services";
import { selectors, useAppSelector } from "../../../state";

export const ADA_STUDENT_SURVEY_URL = "https://cambridge.eu.qualtrics.com/jfe/form/SV_eqwxNBbotqjpKYe";

export const AdaStudentSurveyAlert = () => {
    const { t } = useTranslation();
    const user = useAppSelector(selectors.user.orNull);

    if (!isAda || !isStudent(user)) {
        return null;
    }

    return <Alert color="warning" className="w-100 mx-3 text-start d-flex flex-column flex-md-row align-items-md-center gap-3 mb-4" data-testid="ada-student-survey-alert">
        <span className="flex-grow-1">{t("ada:auth.studentSurvey.message")}</span>
        <Button color="solid" className="text-nowrap flex-shrink-0 align-self-start align-self-md-center" tag="a" href={ADA_STUDENT_SURVEY_URL} target="_blank" rel="noopener noreferrer">
            {t("ada:auth.studentSurvey.button")}
        </Button>
    </Alert>;
};
