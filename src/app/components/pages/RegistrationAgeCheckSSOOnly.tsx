import React from "react";
import {Button, Card, CardBody, Col, Row} from "reactstrap";
import {AUTHENTICATOR_FRIENDLY_NAMES_MAP, AUTHENTICATOR_PROVIDERS, SITE_LOWER_AGE_LIMIT, SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT, SITE_TITLE, siteSpecific} from "../../services";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import { useNavigate } from "react-router";
import { PageContainer } from "../elements/layout/PageContainer";
import { RaspberryPiSignInButton } from "../elements/RaspberryPiSignInButton";
import { GoogleSignInButton } from "../elements/GoogleSignInButton";
import { MicrosoftSignInButton } from "../elements/MicrosoftSignInButton";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";
import { Trans, useTranslation } from "react-i18next";

export const RegistrationAgeCheckSSOOnly = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const returnToHomepage = (event: React.MouseEvent) => {
        event.preventDefault();
        void navigate("/");
    };

    const ageRange = `${SITE_LOWER_AGE_LIMIT}-${SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT - 1}`;

    const authProviderListString = AUTHENTICATOR_PROVIDERS
        .map(auth => AUTHENTICATOR_FRIENDLY_NAMES_MAP[auth])
        .reduce((acc, curr, index, arr) => {
            if (index === 0) return curr;
            return index === arr.length - 1
                ? acc + " or " + curr
                : acc + ", " + curr;
        }, "");

    return siteSpecific(
        <LoginFlowLayout heading={`Age verification: ${ageRange}`} helpLinkTo="/pages/single_sign_on">
            <p>
                As you are between {ageRange}, we need you to sign up using a third-party provider.
                This is so that your account can be safely managed by your school or carers.
            </p>
            <p>Please use one of the signup options below:</p>
            <div className="d-flex flex-column gap-2">
                <MicrosoftSignInButton knownRole="STUDENT" />
                <GoogleSignInButton knownRole="STUDENT" />
            </div>
        </LoginFlowLayout>,

        <PageContainer
            pageTitle={
                <TitleAndBreadcrumb currentPageTitle={t("ada:auth.register.pageTitle", { siteName: SITE_TITLE })} className="mb-4" icon={{type: "icon", icon: "icon-account"}} />
            }
        >
            <Card className="my-7">
                <CardBody>
                    <h3>{t("ada:auth.registration.ageCheck.heading")}</h3>
                    <p><Trans
                        i18nKey="ada:auth.registration.ageCheck.message"
                        components={{
                            strong: <strong />,
                        }}
                        values={{ minAge: SITE_LOWER_AGE_LIMIT, maxAge: SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT - 1 }}
                    /></p>
                    <p>{t("ada:auth.registration.ageCheck.tryOtherProvider", { authProviders: authProviderListString })}</p>
                    <hr/>
                    <div className="d-flex flex-column gap-2">
                        <RaspberryPiSignInButton knownRole="STUDENT" />
                        <GoogleSignInButton knownRole="STUDENT" />
                        <MicrosoftSignInButton knownRole="STUDENT" />
                    </div>
                    <Row className="justify-content-end">
                        <Col sm={4} lg={3} className="d-flex justify-content-end">
                            <Button className="mt-2 w-100" color="keyline" onClick={() => navigate(-1)}>{t("common:button.back")}</Button>
                        </Col>
                        <Col sm={6} lg={4}>
                            <Button className="mt-2 w-100" color="solid" onClick={returnToHomepage}>{t("site:auth.register.homeButton")}</Button>
                        </Col>
                    </Row>
                </CardBody>
            </Card>
        </PageContainer>
    );
};
