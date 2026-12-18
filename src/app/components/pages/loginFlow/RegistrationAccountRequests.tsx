import React from "react";
import {Button} from "reactstrap";
import {Link, useLocation, useNavigate} from "react-router-dom";
import {KEY, persistence, SITE_TITLE} from "../../../services";
import {continueToAfterAuthPath, selectors, useAppSelector} from "../../../state";
import {LoginFlowLayout} from "./LoginFlowLayout";
import {Trans, useTranslation} from "react-i18next";

const useRequestFailed = () => {
    const location = useLocation();
    return !!(location.state as {requestFailed?: boolean} | null)?.requestFailed;
};

const useFinishRegistration = () => {
    const user = useAppSelector(selectors.user.orNull);
    return () => {
        persistence.session.remove(KEY.FIRST_LOGIN);
        continueToAfterAuthPath(user);
    };
};

export const RegistrationTutorInfo = () => {
    const {t} = useTranslation();
    const finish = useFinishRegistration();
    const navigate = useNavigate();
    const requestFailed = useRequestFailed();

    if (requestFailed) {
        return <LoginFlowLayout
            heading={t("sci:auth.loginFlow.tutorInfo.failedHeading")}
            hideHelpLink
            actions={<>
                <Button color="solid" block onClick={() => navigate("/tutor_account_request")}>{t("sci:auth.loginFlow.tutorInfo.requestButton")}</Button>
                <Button color="keyline" block onClick={finish}>{t("sci:auth.loginFlow.goHome")}</Button>
            </>}
        >
            <div role="alert" className="text-danger">
                <p className="fw-bold mb-1">{t("sci:auth.loginFlow.tutorInfo.failedTitle")}</p>
                <p>{t("sci:auth.loginFlow.tutorInfo.failedBody")}</p>
            </div>
            <p>{t("sci:auth.loginFlow.tutorInfo.failedMeantime", {siteTitle: SITE_TITLE})}</p>
        </LoginFlowLayout>;
    }

    return <LoginFlowLayout
        heading={t("sci:auth.loginFlow.tutorInfo.heading")}
        hideHelpLink
        actions={<Button color="solid" block onClick={finish}>{t("sci:auth.loginFlow.goHome")}</Button>}
    >
        <p><Trans i18nKey="sci:auth.loginFlow.tutorInfo.requestReceived" components={{strong: <strong />}} /></p>
        <p>{t("sci:auth.loginFlow.tutorInfo.onceApproved")}</p>
        <p><Trans
            i18nKey="sci:auth.loginFlow.tutorInfo.teacherInstead"
            components={{teacherRequestLink: <Link to="/teacher_account_request" />}}
        /></p>
    </LoginFlowLayout>;
};

export const RegistrationTeacherSubmitted = () => {
    const {t} = useTranslation();
    const finish = useFinishRegistration();
    const navigate = useNavigate();
    const requestFailed = useRequestFailed();

    if (requestFailed) {
        return <LoginFlowLayout
            heading={t("sci:auth.loginFlow.teacherSubmitted.failedHeading")}
            hideHelpLink
            actions={<>
                <Button color="solid" block onClick={() => navigate("/teacher_account_request")}>{t("sci:auth.loginFlow.teacherSubmitted.requestButton")}</Button>
                <Button color="keyline" block onClick={finish}>{t("sci:auth.loginFlow.goHome")}</Button>
            </>}
        >
            <div role="alert" className="text-danger">
                <p className="fw-bold mb-1">{t("sci:auth.loginFlow.teacherSubmitted.failedTitle")}</p>
                <p>{t("sci:auth.loginFlow.teacherSubmitted.failedBody")}</p>
            </div>
            <p>{t("sci:auth.loginFlow.teacherSubmitted.failedMeantime", {siteTitle: SITE_TITLE})}</p>
        </LoginFlowLayout>;
    }

    return <LoginFlowLayout
        heading={t("sci:auth.loginFlow.teacherSubmitted.heading")}
        illustration="success"
        hideHelpLink
        actions={<Button color="solid" block onClick={finish}>{t("sci:auth.loginFlow.goHome")}</Button>}
    >
        <p>{t("sci:auth.loginFlow.teacherSubmitted.body", {siteTitle: SITE_TITLE})}</p>
    </LoginFlowLayout>;
};
