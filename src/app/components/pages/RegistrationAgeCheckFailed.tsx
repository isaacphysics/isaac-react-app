import React from "react";
import {Button, Card, CardBody, Col, Row} from "reactstrap";
import {SITE_LOWER_AGE_LIMIT, SITE_TITLE, siteSpecific} from "../../services";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import { useNavigate } from "react-router";
import { PageContainer } from "../elements/layout/PageContainer";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";
import { Trans, useTranslation } from "react-i18next";

export const RegistrationAgeCheckFailed = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const returnToHomepage = (event: React.MouseEvent) => {
        event.preventDefault();
        void navigate("/");
    };

    const unableToCreate = <p>{t("account:auth.ageCheckFailed.restrictionMessage", { minAge: SITE_LOWER_AGE_LIMIT })}</p>;

    return siteSpecific(
        <LoginFlowLayout
            heading={t("sci:auth.loginFlow.ageCheckFailed.heading", { minAge: SITE_LOWER_AGE_LIMIT })}
            hideHelpLink
            actions={<Button color="keyline" block onClick={returnToHomepage}>{t("sci:auth.loginFlow.goHome")}</Button>}
        >
            {unableToCreate}
            <p><Trans i18nKey="sci:auth.ageCheckFailed.freeAccessNote" components={{ b: <b /> }} /></p>
        </LoginFlowLayout>,

        <PageContainer
            pageTitle={
                <TitleAndBreadcrumb currentPageTitle={t("account:auth.registration.pageTitle", { siteTitle: SITE_TITLE })} className="mb-4" icon={{type: "icon", icon: "icon-account"}} />
            }
        >
            <Card className="my-7">
                <CardBody>
                    <h2 className="h3">{t("account:auth.ageCheckFailed.heading")}</h2>
                    {unableToCreate}
                    <p><Trans i18nKey="ada:auth.ageCheckFailed.freeAccessNote" components={{ b: <b /> }} /></p>
                    <hr/>
                    <Row className="justify-content-end">
                        <Col sm={4} lg={3} className="d-flex justify-content-end">
                            <Button className="mt-2 w-100" color="keyline" onClick={() => navigate(-1)}>{t("common:button.back")}</Button>
                        </Col>
                        <Col sm={6} lg={4}>
                            <Button className="mt-2 w-100" color="solid" onClick={returnToHomepage}>{t("site:auth.ageCheckFailed.returnButton")}</Button>
                        </Col>
                    </Row>
                </CardBody>
            </Card>
        </PageContainer>
    );
};
