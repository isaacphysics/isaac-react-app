import React, {useState} from "react";
import {
    Button,
    Card,
    CardBody,
    Col,
    Form,
    FormFeedback,
    FormGroup,
    Input,
    Label,
    Row
} from "reactstrap";
import {confirmThen, isAda, SITE_LOWER_AGE_LIMIT, SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT, SITE_TITLE, siteSpecific} from "../../services";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import classNames from "classnames";
import { useNavigate } from "react-router";
import { PageContainer } from "../elements/layout/PageContainer";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";

type AgePermission = "denied" | "SSO_only" | "allowed";

const AGE_OPTIONS: {permission: AgePermission, id: string, label: string}[] = [
    {permission: "allowed", id: "registration-age-check-over", label: siteSpecific(`${SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT} or over`, `${SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT} and over`)},
    {permission: "SSO_only", id: "registration-age-check-SSO_only", label: siteSpecific(
        `${SITE_LOWER_AGE_LIMIT}-${SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT - 1}`,
        `${SITE_LOWER_AGE_LIMIT} - ${SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT - 1} years old`
    )},
    {permission: "denied", id: "registration-age-check-under", label: `${SITE_LOWER_AGE_LIMIT - 1} or under`},
];

export const RegistrationAgeCheck = () => {

    const navigate = useNavigate();

    const [agePermission, setAgePermission] = useState<AgePermission | undefined>(undefined);
    const [submissionAttempted, setSubmissionAttempted] = useState<boolean>(false);

    const submit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmissionAttempted(true);

        switch (agePermission) {
            case "allowed":
                void navigate("/register/student/details");
                break;
            case "SSO_only":
                void navigate("/register/student/sso_only");
                break;
            case "denied":
                void navigate("/register/student/age_denied");
                break;
        }
    };

    const goBack = () => {
        confirmThen(
            "Are you sure you want go back? Any information you have entered will be lost.",
            () => navigate(siteSpecific("/register/role", "/register")));
    };

    const isInvalid = submissionAttempted && agePermission === undefined;

    const ageOptions = <fieldset>
        {siteSpecific(
            <legend className="login-flow-subheading">How old are you?</legend>,
            <h2 className="h3">How old are you?</h2>
        )}
        <p>We can only create accounts for users {siteSpecific("aged", "")} {SITE_LOWER_AGE_LIMIT}{siteSpecific(" and", " years old or")} over.</p>
        {siteSpecific([...AGE_OPTIONS].reverse(), AGE_OPTIONS).map(option =>
            <FormGroup check key={option.permission} className="d-flex align-items-center my-2">
                <Input
                    id={option.id}
                    className={classNames("d-inline", {"mb-1" : isAda})}
                    type="radio"
                    checked={agePermission === option.permission}
                    onChange={() => {setAgePermission(option.permission);}}
                    color="primary"
                    invalid={isInvalid}
                />
                <Label htmlFor={option.id} className="ms-2 mb-0">{option.label}</Label>
            </FormGroup>
        )}
        <FormFeedback className={classNames({"d-block": isInvalid})}>
            Please make a selection.
        </FormFeedback>
    </fieldset>;

    return siteSpecific(
        <LoginFlowLayout heading="Age verification">
            <Form onSubmit={submit}>
                {ageOptions}
                <div className="login-flow-actions">
                    <Button type="submit" color="solid" block>Next</Button>
                    <Button color="keyline" block onClick={goBack}>Go back</Button>
                </div>
            </Form>
        </LoginFlowLayout>,

        <PageContainer
            pageTitle={
                <TitleAndBreadcrumb currentPageTitle={`Create an ${SITE_TITLE} account`} className="mb-4" icon={{type: "icon", icon: "icon-account"}} />
            }
        >
            <Card className="my-7">
                <CardBody>
                    <Form onSubmit={submit}>
                        {ageOptions}
                        <hr/>
                        <Row className="justify-content-end">
                            <Col sm={4} lg={3} className="d-flex justify-content-end mb-1 mb-sm-0">
                                <Button className="w-100 h-100" color="keyline" onClick={goBack}>Back</Button>
                            </Col>
                            <Col sm={5} lg={3}>
                                <Button type="submit" color="solid" className="w-100 h-100">Continue</Button>
                            </Col>
                        </Row>
                    </Form>
                </CardBody>
            </Card>
        </PageContainer>
    );
};
