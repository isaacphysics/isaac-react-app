import React from "react";
import {Button, Card, CardBody, Col, Row} from "reactstrap";
import {SITE_LOWER_AGE_LIMIT, SITE_TITLE, siteSpecific} from "../../services";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import { useNavigate } from "react-router";
import { PageContainer } from "../elements/layout/PageContainer";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";

export const RegistrationAgeCheckFailed = () => {
    const navigate = useNavigate();

    const returnToHomepage = (event: React.MouseEvent) => {
        event.preventDefault();
        void navigate("/");
    };

    const unableToCreate = <p>Unfortunately, we aren&apos;t able to offer accounts to students under {SITE_LOWER_AGE_LIMIT} years old.</p>;

    return siteSpecific(
        <LoginFlowLayout
            heading={`Age verification: under ${SITE_LOWER_AGE_LIMIT}`}
            hideHelpLink
            actions={<Button color="keyline" block onClick={returnToHomepage}>Go home</Button>}
        >
            {unableToCreate}
            <p><b>But you can still access the whole site for free!</b> You just won&apos;t be able to track your progress.</p>
        </LoginFlowLayout>,

        <PageContainer
            pageTitle={
                <TitleAndBreadcrumb currentPageTitle={`Create an ${SITE_TITLE} account`} className="mb-4" icon={{type: "icon", icon: "icon-account"}} />
            }
        >
            <Card className="my-7">
                <CardBody>
                    <h2 className="h3">Unable to create account</h2>
                    {unableToCreate}
                    <p><b>However, you can still access the whole site for free!</b> However you will not be able to track your progress.</p>
                    <hr/>
                    <Row className="justify-content-end">
                        <Col sm={4} lg={3} className="d-flex justify-content-end">
                            <Button className="mt-2 w-100" color="keyline" onClick={() => navigate(-1)}>Back</Button>
                        </Col>
                        <Col sm={6} lg={4}>
                            <Button className="mt-2 w-100" color="solid" onClick={returnToHomepage}>Go home</Button>
                        </Col>
                    </Row>
                </CardBody>
            </Card>
        </PageContainer>
    );
};
