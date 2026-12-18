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
import {confirmThen, isAda, isPhy, SITE_LOWER_AGE_LIMIT, SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT, SITE_TITLE, siteSpecific} from "../../services";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import classNames from "classnames";
import { useNavigate } from "react-router";
import { PageContainer } from "../elements/layout/PageContainer";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";
import { useTranslation } from "react-i18next";

type AgePermission = "denied" | "sso_only" | "allowed";

export const RegistrationAgeCheck = () => {
    const { t } = useTranslation();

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
            case "sso_only":
                void navigate("/register/student/sso_only");
                break;
            case "denied":
                void navigate("/register/student/age_denied");
                break;
        }
    };

    const goBack = () => {
        confirmThen(
            t("account:auth.registration.goBackConfirm"),
            () => navigate(siteSpecific("/register/role", "/register")));
    };

    const isInvalid = submissionAttempted && agePermission === undefined;

    const ageOptions: {permission: AgePermission, id: string, label: string}[] = [
        {permission: "allowed", id: "registration-age-check-over", label: siteSpecific(
            t("sci:auth.loginFlow.ageCheck.optionOver", { minAge: SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT }),
            t("account:auth.registration.ageCheck.optionOver", { minAgeWithConsent: SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT })
        )},
        {permission: "sso_only", id: "registration-age-check-sso_only", label: siteSpecific(
            t("sci:auth.loginFlow.ageCheck.optionBetween", { minAge: SITE_LOWER_AGE_LIMIT, maxAge: SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT - 1 }),
            t("account:auth.registration.ageCheck.optionBetween", { minAge: SITE_LOWER_AGE_LIMIT, maxAgeWithConsent: SITE_LOWER_AGE_LIMIT_WITHOUT_PARENTAL_CONSENT - 1 })
        )},
        {permission: "denied", id: "registration-age-check-under", label: t("account:auth.registration.ageCheck.optionUnder", { maxAge: SITE_LOWER_AGE_LIMIT - 1 })},
    ];

    const ageOptionsFieldset = <fieldset>
        {siteSpecific(
            <legend className="login-flow-subheading">{t("account:auth.registration.ageCheck.ageQuestion")}</legend>,
            <h2 className="h3">{t("account:auth.registration.ageCheck.ageQuestion")}</h2>
        )}
        <p>{siteSpecific(
            t("sci:auth.loginFlow.ageCheck.terms", { minAge: SITE_LOWER_AGE_LIMIT }),
            t("account:auth.registration.ageCheck.terms", { minAge: SITE_LOWER_AGE_LIMIT })
        )}</p>
        {siteSpecific([...ageOptions].reverse(), ageOptions).map(option =>
            <FormGroup check key={option.permission} className={classNames("my-2", {"d-flex align-items-center": isPhy || option.permission !== "denied"})}>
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
            {t("account:auth.registration.ageCheck.selectionRequired")}
        </FormFeedback>
    </fieldset>;

    return siteSpecific(
        <LoginFlowLayout heading={t("sci:auth.loginFlow.ageCheck.heading")}>
            <Form onSubmit={submit}>
                {ageOptionsFieldset}
                <div className="login-flow-actions">
                    <Button type="submit" color="solid" block>{t("common:button.next")}</Button>
                    <Button color="keyline" block onClick={goBack}>{t("sci:auth.loginFlow.goBack")}</Button>
                </div>
            </Form>
        </LoginFlowLayout>,

        <PageContainer
            pageTitle={
                <TitleAndBreadcrumb currentPageTitle={t("account:auth.registration.pageTitle", { siteTitle: SITE_TITLE })} className="mb-4" icon={{type: "icon", icon: "icon-account"}} />
            }
        >
            <Card className="my-7">
                <CardBody>
                    <Form onSubmit={submit}>
                        {ageOptionsFieldset}
                        <hr/>
                        <Row className="justify-content-end">
                            <Col sm={4} lg={3} className="d-flex justify-content-end mb-1 mb-sm-0">
                                <Button className="w-100 h-100" color="keyline" onClick={goBack}>{t("common:button.back")}</Button>
                            </Col>
                            <Col sm={5} lg={3}>
                                <Button type="submit" color="solid" className="w-100 h-100">{t("common:button.continue")}</Button>
                            </Col>
                        </Row>
                    </Form>
                </CardBody>
            </Card>
        </PageContainer>
    );
};
