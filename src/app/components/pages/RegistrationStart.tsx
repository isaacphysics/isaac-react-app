import React from "react";
import {Button, Card, CardBody, Col, Row} from "reactstrap";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import {RaspberryPiSignInButton} from "../elements/RaspberryPiSignInButton";
import {GoogleSignInButton} from "../elements/GoogleSignInButton";
import {SITE_TITLE, siteSpecific} from "../../services";
import { MicrosoftSignInButton } from "../elements/MicrosoftSignInButton";
import { Navigate, useNavigate } from "react-router";
import { PageContainer } from "../elements/layout/PageContainer";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";
import { selectors, useAppSelector } from "../../state";
import { useTranslation } from "react-i18next";

export const RegistrationStart = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const user = useAppSelector(selectors.user.orNull);

    const emailSignUp = (event: React.MouseEvent) => {
        event.preventDefault();
        void navigate("/register/role");
    };

    const login = (event: React.MouseEvent) => {
        event.preventDefault();
        void navigate(siteSpecific("/login/email", "/login"));
    };

    if (siteSpecific(user?.loggedIn, false)) {
        // On Isaac this page is also the log in page
        return <Navigate to="/" replace />;
    }

    return siteSpecific(
        <LoginFlowLayout heading={t("sci:auth.loginFlow.welcome.heading", {siteTitle: SITE_TITLE})} illustration="welcome">
            <div className="login-flow-welcome-options">
                <div className="d-flex flex-column gap-2">
                    <MicrosoftSignInButton />
                    <GoogleSignInButton />
                </div>
                <div className="login-flow-divider" role="separator">
                    <span>{t("sci:auth.loginFlow.welcome.emailDivider")}</span>
                </div>
                <div className="d-flex gap-2">
                    <Button color="solid" className="w-50" onClick={emailSignUp}>{t("sci:auth.loginFlow.welcome.register")}</Button>
                    <Button color="keyline" className="w-50" onClick={login}>{t("common:button.logIn")}</Button>
                </div>
            </div>
        </LoginFlowLayout>,

        <PageContainer
            pageTitle={
                <TitleAndBreadcrumb currentPageTitle={t("account:auth.registration.pageTitle", { siteTitle: SITE_TITLE })} className="mb-4" icon={{type: "icon", icon: "icon-account"}} />
            }
        >
            <Card className="my-5">
                <CardBody>
                    <Row className="align-items-start">
                        <Col xs={12} lg={6}>
                            <div className="mb-5">
                                <h3>{t("ada:auth.register.signupChoiceTitle")}</h3>
                                <p>{t("ada:auth.register.signupChoiceDescription")}</p>
                            </div>
                            <div className="my-7">
                                <h3>{t("account:auth.registration.socialSignIn.title")}</h3>
                                <div className="d-flex flex-column gap-2 mb-2">
                                    <RaspberryPiSignInButton />
                                    <GoogleSignInButton />
                                    <MicrosoftSignInButton />
                                </div>
                            </div>
                            <div className="my-5">
                                <h3>{t("account:auth.registration.emailSection.title")}</h3>
                                <Button block onClick={emailSignUp}>{t("account:auth.registration.emailSection.button")}</Button>
                            </div>
                            <hr/>
                            <div className="my-5">
                                <h3>{t("account:auth.register.existingAccount")}</h3>
                                <Button color="keyline" block onClick={login}>{t("common:button.logIn")}</Button>
                            </div>
                        </Col>
                        <Col xs={12} lg={6}>
                            <img className="d-none d-lg-block img-fluid mx-auto" src={"/assets/cs/decor/register-3x4.png"} alt="" />
                        </Col>
                    </Row>
                </CardBody>
            </Card>
        </PageContainer>
    );
};
