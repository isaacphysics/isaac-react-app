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

export const RegistrationStart = () => {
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
        <LoginFlowLayout heading={`Welcome to ${SITE_TITLE}!`} illustration="welcome">
            <div className="login-flow-welcome-options">
                <div className="d-flex flex-column gap-2">
                    <MicrosoftSignInButton />
                    <GoogleSignInButton />
                </div>
                <div className="login-flow-divider" role="separator">
                    <span>or use an email:</span>
                </div>
                <div className="d-flex gap-2">
                    <Button color="solid" className="w-50" onClick={emailSignUp}>Register</Button>
                    <Button color="keyline" className="w-50" onClick={login}>Log in</Button>
                </div>
            </div>
        </LoginFlowLayout>,

        <PageContainer
            pageTitle={
                <TitleAndBreadcrumb currentPageTitle={`Create an ${SITE_TITLE} account`} className="mb-4" icon={{type: "icon", icon: "icon-account"}} />
            }
        >
            <Card className="my-5">
                <CardBody>
                    <Row className="align-items-start">
                        <Col xs={12} lg={6}>
                            <div className="mb-5">
                                <h3>How would you like to sign up?</h3>
                                <p>You will have access to the same content no matter how you sign up.</p>
                            </div>
                            <div className="my-7">
                                <h3>Continue with:</h3>
                                <div className="d-flex flex-column gap-2 mb-2">
                                    <RaspberryPiSignInButton />
                                    <GoogleSignInButton />
                                    <MicrosoftSignInButton />
                                </div>
                            </div>
                            <div className="my-5">
                                <h3>Or use an email:</h3>
                                <Button block onClick={emailSignUp}>Sign up with email</Button>
                            </div>
                            <hr/>
                            <div className="my-5">
                                <h3>Already have an account?</h3>
                                <Button color="keyline" block onClick={login}>Log in</Button>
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
