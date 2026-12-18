import React, {useEffect, useState} from "react";
import {
    Button,
    Card,
    CardBody,
    Col,
    Form,
    FormFeedback,
    FormGroup,
    Input,
    InputGroup,
    Label,
    Row
} from "reactstrap";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import {extractTeacherName, isAda, isPhy, KEY, persistence, SITE_TITLE} from "../../services";
import {
    continueToAfterAuthPath,
    selectors,
    useAppDispatch,
    useAppSelector,
    useGetActiveAuthorisationsQuery,
    useLazyGetTokenOwnerQuery
} from "../../state";
import { authenticateWithTokenAfterPrompt } from "../elements/panels/TeacherConnections";
import { useNavigate } from "react-router";
import { PageContainer } from "../elements/layout/PageContainer";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";
import { Trans, useTranslation } from "react-i18next";
import { TransAnchor } from "../elements/TransAnchor";

export const RegistrationTeacherConnect = () => {
    const { t } = useTranslation();
    const dispatch = useAppDispatch();
    const user = useAppSelector(selectors.user.orNull);
    const navigate = useNavigate();

    const [getTokenOwner] = useLazyGetTokenOwnerQuery();
    const [authenticationToken, setAuthenticationToken] = useState<string | undefined>("");
    const [submissionAttempted, setSubmissionAttempted] = useState<boolean>(false);

    const {data: activeAuthorisations} = useGetActiveAuthorisationsQuery(user && user.loggedIn && user.id || undefined);

    const codeIsValid = authenticationToken && authenticationToken.length > 0;

    function submit(event: React.FormEvent<HTMLFormElement | HTMLButtonElement>) {
        if (event) {event.preventDefault(); event.stopPropagation();}
        setSubmissionAttempted(true);
        if (user && user.loggedIn && user.id && codeIsValid) {
            void authenticateWithTokenAfterPrompt(user.id, authenticationToken, dispatch, getTokenOwner);
        }
    }

    const continueToNext = (event: React.MouseEvent) => {
        event.preventDefault();
        void navigate("/register/preferences");
    };

    const finishRegistration = (event: React.MouseEvent) => {
        event.preventDefault();
        persistence.session.remove(KEY.FIRST_LOGIN);
        continueToAfterAuthPath(user);
    };

    useEffect(() => {
        // If the AFTER_AUTH_PATH is a teacher connection URL, we'll deal with it here instead.
        const afterAuthPath = persistence.load(KEY.AFTER_AUTH_PATH);
        if (afterAuthPath && afterAuthPath.includes("authToken")) {
            setAuthenticationToken(afterAuthPath.split("?authToken=").at(-1)?.toUpperCase().replace(/ /g,''));
            persistence.remove(KEY.AFTER_AUTH_PATH);
        }
    }, []);


    const connectedTeachers = activeAuthorisations && activeAuthorisations.length > 0 &&
        <ul>
            {activeAuthorisations.map((auth) => (
                <li key={auth.id}>{extractTeacherName(auth)} - ({auth.email})</li>
            ))}
        </ul>;

    const connectCodeInput = (label: React.ReactNode, buttonColor: string, placeholder?: string) => <FormGroup className="form-group">
        {label}
        {isAda && <p className={"input-description"}>{t("ada:auth.teacherConnect.codeHelp")}</p>}
        <InputGroup className={"separate-input-group mb-4 d-flex flex-row align-items-center"}>
            <Input
                id="connect-code-input"
                type="text"
                name="connect-code"
                placeholder={placeholder}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAuthenticationToken(e.target.value)}
                invalid={submissionAttempted && !codeIsValid}
                aria-describedby="codeValidationMessage"
                value={authenticationToken}
            />
            <div className="input-group-append">
                <Button disabled={!codeIsValid} onClick={submit} color={buttonColor}>
                    {t("common:button.connect")}
                </Button>
            </div>
        </InputGroup>
        <FormFeedback id="codeValidationMessage">
            {t("account:auth.teacherConnect.codeError")}
        </FormFeedback>
    </FormGroup>;

    if (isPhy) {
        return <LoginFlowLayout
            heading={t("sci:auth.loginFlow.teacherConnect.heading")}
            illustration="success"
            hideHelpLink
            actions={<Button color="keyline" block onClick={finishRegistration}>{t("sci:auth.loginFlow.goHome")}</Button>}
        >
            <Form onSubmit={submit}>
                <p>{t("sci:auth.loginFlow.teacherConnect.intro")}</p>
                {connectCodeInput(<Label className="visually-hidden" htmlFor="connect-code-input">{t("sci:auth.loginFlow.teacherConnect.codeLabel")}</Label>, "solid", t("sci:auth.loginFlow.teacherConnect.codeLabel"))}
                <p className="mb-1">{t("sci:auth.loginFlow.teacherConnect.connectedTeachers")}</p>
                {connectedTeachers || <p className="small fst-italic text-muted">{t("sci:auth.loginFlow.teacherConnect.noConnectedTeachers")}</p>}
            </Form>
        </LoginFlowLayout>;
    }

    return <PageContainer
        pageTitle={
            <TitleAndBreadcrumb currentPageTitle={t("account:auth.registration.pageTitle", { siteTitle: SITE_TITLE })} className="mb-4" icon={{type: "icon", icon: "icon-account"}}/>
        }
    >
        <Card className={"my-7"}>
            <CardBody>
                <Form onSubmit={submit}>
                    <h2 className="h3">{t("account:auth.teacherConnect.heading")}</h2>
                    <p><Trans
                        i18nKey="ada:auth.teacherConnect.groupInfo"
                        components={{
                            learnMoreLink: <TransAnchor href="/support/student/general" />,
                        }}
                    /></p>
                    <p>{t("ada:auth.teacherConnect.skipNote")}</p>
                    <Col xs={12} lg={6}>
                        {connectCodeInput(<Label className={"fw-bold"} htmlFor="connect-code-input">{t("common:label.teacherConnectionCode")}</Label>, "keyline")}
                        {connectedTeachers &&
                            <div className="mb-3">
                                <div className="h5">{t("account:auth.teacherConnect.connectedTeachers")}</div>
                                {connectedTeachers}
                            </div>
                        }
                    </Col>
                    <hr />
                    <Row className="justify-content-end">
                        <Col xs={6} md={4} lg={3}>
                            <Button className="w-100 my-2 px-2" color="solid" onClick={continueToNext}>{t("common:button.continue")}</Button>
                        </Col>
                    </Row>
                </Form>
            </CardBody>
        </Card>
    </PageContainer>;
};
