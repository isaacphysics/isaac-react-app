import React, {useState} from "react";
import {Button, Card, CardBody, CardText, CardTitle, Col, Container, Form, FormFeedback, Row} from "reactstrap";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import {SITE_TITLE, siteSpecific, useQueryParams} from "../../services";
import { useNavigate } from "react-router";
import classNames from "classnames";
import { UserRole } from "../../../IsaacApiTypes";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";
import { Trans, useTranslation } from "react-i18next";
import { TransAnchor } from "../elements/TransAnchor";

type SignupRole = Extract<UserRole, "STUDENT" | "TUTOR" | "TEACHER">;

export const RegistrationRoleSelect = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const params = useQueryParams();
    const isSSO = params.method === "sso";

    const phyRoleOptions: {role: SignupRole, label: string, subLabel?: string, image: string}[] = [
        {role: "STUDENT", label: t("sci:auth.loginFlow.roleSelect.student"), image: "/assets/phy/decor/login/role-student.svg"},
        {role: "TUTOR", label: t("sci:auth.loginFlow.roleSelect.tutor"), image: "/assets/phy/decor/login/role-tutor.svg"},
        {role: "TEACHER", label: t("sci:auth.loginFlow.roleSelect.teacher"), subLabel: t("sci:auth.loginFlow.roleSelect.teacherSubLabel"), image: "/assets/phy/decor/login/role-teacher.svg"},
    ];

    const [selectedRole, setSelectedRole] = useState<SignupRole>();
    const [submissionAttempted, setSubmissionAttempted] = useState(false);

    const continueAs = (role: SignupRole) => {
        if (role === "STUDENT" && !isSSO) {
            void navigate("/register/student/age");
        } else {
            // skip age check for students using SSO, as the provider is assumed to handle this for us
            void navigate(`/register/${role.toLowerCase()}/details`);
        }
    };

    const teacherSignUp = (event: React.MouseEvent) => {
        event.preventDefault();
        continueAs("TEACHER");
    };

    const studentSignup = (event: React.MouseEvent) => {
        event.preventDefault();
        continueAs("STUDENT");
    };

    const submit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmissionAttempted(true);
        if (selectedRole) continueAs(selectedRole);
    };

    return siteSpecific(
        <LoginFlowLayout heading={t("sci:auth.loginFlow.roleSelect.heading")}>
            <Form onSubmit={submit}>
                <fieldset>
                    <legend className="login-flow-subheading">{t("sci:auth.loginFlow.roleSelect.question")}</legend>
                    <div className="login-flow-role-options">
                        {phyRoleOptions.map(option =>
                            <label key={option.role} className={classNames("login-flow-role-option", {"selected": selectedRole === option.role})}>
                                <input
                                    type="radio"
                                    name="signup-role"
                                    className="visually-hidden"
                                    value={option.role}
                                    checked={selectedRole === option.role}
                                    onChange={() => setSelectedRole(option.role)}
                                />
                                <img src={option.image} alt="" className="login-flow-role-image" />
                                <span className="login-flow-role-label">
                                    {option.label}
                                    {option.subLabel && <span className="login-flow-role-sublabel">{option.subLabel}</span>}
                                </span>
                            </label>
                        )}
                    </div>
                    <FormFeedback className={classNames({"d-block": submissionAttempted && !selectedRole})}>
                        {t("sci:auth.loginFlow.roleSelect.selectionRequired")}
                    </FormFeedback>
                </fieldset>
                <div className="login-flow-actions">
                    <Button type="submit" color="solid" block>{t("common:button.next")}</Button>
                    {!isSSO && <Button color="keyline" block onClick={() => navigate("/login")}>{t("sci:auth.loginFlow.goBack")}</Button>}
                </div>
            </Form>
        </LoginFlowLayout>,

        <Container>
            <TitleAndBreadcrumb currentPageTitle={t("account:auth.registration.pageTitle", { siteTitle: SITE_TITLE })} className="mb-4" icon={{type: "icon", icon: "icon-account"}}/>
            <Card className="my-7">
                <CardBody>
                    <h2>{t("ada:auth.roleSelect.heading")}</h2>
                    <p>{t("ada:auth.roleSelect.description")}</p>
                    <Row className="gy-3">
                        <Col xs={12} lg={6}>
                            <Card className="h-100 border-1">
                                <CardBody className="d-flex flex-column">
                                    <CardTitle>
                                        <h3>{t("common:role.student")}</h3>
                                    </CardTitle>
                                    <CardText>
                                        <p>{t("ada:auth.roleSelect.student.intro")}</p>
                                        <ul>
                                            <li>{t("ada:auth.roleSelect.student.featurePreferences")}</li>
                                            <li>{t("ada:auth.roleSelect.student.featureProgress")}</li>
                                            <li>See all assignments set by your teacher(s)</li>
                                        </ul>
                                    </CardText>
                                    <Button block className="align-self-end mt-auto" onClick={studentSignup}>{t("ada:auth.roleSelect.student.button")}</Button>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col xs={12} lg={6}>
                            <Card className="h-100 border-1">
                                <CardBody className="d-flex flex-column">
                                    <CardTitle>
                                        <h3>{t("common:role.teacher")}</h3>
                                    </CardTitle>
                                    <CardText>
                                        <p>{t("ada:auth.roleSelect.teacher.intro")}</p>
                                        <ul>
                                            <li>{t("ada:auth.roleSelect.teacher.featureGroups")}</li>
                                            <li>{t("ada:auth.roleSelect.teacher.featureQuizzes")}</li>
                                            <li>{t("ada:auth.roleSelect.teacher.featureProgress")}</li>
                                        </ul>
                                        <p>
                                            <Trans
                                                i18nKey="ada:auth.roleSelect.teacher.noAccessNote"
                                                components={{
                                                    learnMoreLink: <TransAnchor href="/support/teacher/general" />,
                                                }}
                                            />
                                        </p>
                                    </CardText>
                                    <Button block className="align-self-end mt-auto" onClick={teacherSignUp}>{t("common:button.iAmATeacher")}</Button>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </CardBody>
            </Card>
        </Container>
    );
};
