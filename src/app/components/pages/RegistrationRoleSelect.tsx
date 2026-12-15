import React, {useState} from "react";
import {Button, Card, CardBody, CardText, CardTitle, Col, Container, Form, FormFeedback, Row} from "reactstrap";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import {SITE_TITLE, siteSpecific, useQueryParams} from "../../services";
import { useNavigate } from "react-router";
import classNames from "classnames";
import { UserRole } from "../../../IsaacApiTypes";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";

type SignupRole = Extract<UserRole, "STUDENT" | "TUTOR" | "TEACHER">;

const PHY_ROLE_OPTIONS: {role: SignupRole, label: string, subLabel?: string, image: string}[] = [
    {role: "STUDENT", label: "Student", image: "/assets/phy/decor/login/role-student.svg"},
    {role: "TUTOR", label: "Parent or tutor", image: "/assets/phy/decor/login/role-tutor.svg"},
    {role: "TEACHER", label: "Teacher", subLabel: "(including trainee teachers)", image: "/assets/phy/decor/login/role-teacher.svg"},
];

export const RegistrationRoleSelect = () => {
    const navigate = useNavigate();
    const params = useQueryParams();
    const isSSO = params.method === "SSO";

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
        <LoginFlowLayout heading="Register a new account">
            <Form onSubmit={submit}>
                <fieldset>
                    <legend className="login-flow-subheading">Which best describes you?</legend>
                    <div className="login-flow-role-options">
                        {PHY_ROLE_OPTIONS.map(option =>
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
                        Please choose an option.
                    </FormFeedback>
                </fieldset>
                <div className="login-flow-actions">
                    <Button type="submit" color="solid" block>Next</Button>
                    {!isSSO && <Button color="keyline" block onClick={() => navigate("/login")}>Go back</Button>}
                </div>
            </Form>
        </LoginFlowLayout>,

        <Container>
            <TitleAndBreadcrumb currentPageTitle={`Create an ${SITE_TITLE} account`} className="mb-4" icon={{type: "icon", icon: "icon-account"}}/>
            <Card className="my-7">
                <CardBody>
                    <h2>Are you a student or a teacher?</h2>
                    <p>Knowing if you are a student or a teacher means we can make sure you have access to the right features.</p>
                    <Row>
                        <Col xs={12} lg={6}>
                            <Card className="h-100 border-1">
                                <CardBody className="d-flex flex-column">
                                    <CardTitle>
                                        <h3>Student</h3>
                                    </CardTitle>
                                    <CardText>
                                        <p>With a student account you can:</p>
                                        <ul>
                                            <li>Set your preferences so that you see content relevant to you</li>
                                            <li>Track your progress, including how many questions you have answered by topic</li>
                                            <li>See all assignments set by your teacher(s)</li>
                                        </ul>
                                    </CardText>
                                    <Button block className="align-self-end mt-auto" onClick={studentSignup}>I am a student</Button>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col xs={12} lg={6}>
                            <Card className="h-100 border-1">
                                <CardBody className="d-flex flex-column">
                                    <CardTitle>
                                        <h3>Teacher</h3>
                                    </CardTitle>
                                    <CardText>
                                        <p>With a teacher account you can:</p>
                                        <ul>
                                            <li>Create groups and invite students to join them</li>
                                            <li>Create quizzes from the questions available, and assign them to your groups</li>
                                            <li>View the progress of the students in your groups</li>
                                        </ul>
                                        <p>
                                            Teacher accounts do not give you access to the answers. <a href="/support/teacher/general">Learn more</a>
                                        </p>
                                    </CardText>
                                    <Button block className="align-self-end mt-auto" onClick={teacherSignUp}>I am a teacher</Button>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                </CardBody>
            </Card>
        </Container>
    );
};
