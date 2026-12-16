import React, { ReactNode } from "react";
import {Link, useLocation} from "react-router-dom";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import { Container, Row, Col } from "reactstrap";
import { type fetchErrorFromParameters } from "../../state";
import { isPhy, SITE_TITLE_SHORT, siteSpecific } from "../../services";
import { useNavigate } from "react-router";
import { Button } from "reactstrap";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";
import { Trans, useTranslation } from "react-i18next";

type State = { errorMessage?: string, provider?: string, providerErrors: ReturnType<typeof fetchErrorFromParameters>};

export const AuthError = () => {
    const location = useLocation();
    const state = location.state as State | undefined;
    if (isPhy && state?.errorMessage?.startsWith('You do not use')) {
        return <SSOLoginFailed state={state}/>;
    }
    return <Container role="region" aria-label="Authentication Error">
        <TitleAndBreadcrumb currentPageTitle="Authentication error" breadcrumbTitleOverride="Authentication error" icon={{type: "icon", icon: "icon-error"}}/>
        <Row className="pt-4">
            <Col>
                <ErrorMessage state={location.state}/>
            </Col>
        </Row>
    </Container>;
};

const ErrorMessage = ({ state }: { state?: State }) => {
    if (state?.errorMessage?.startsWith('You do not use')) {
        return <AccountNotLinked state={state}/>;
    } else if (state?.provider === 'microsoft' && state?.providerErrors?.errorDescription?.startsWith('AADSTS65004')) {
        return <ConsentMissingMicrosoft/>;
    } else {
        return <GenericError state={state}/>;
    }
};

const SSOLoginFailed = ({ state }: { state: State }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const provider = state.provider?.toLowerCase() === 'google' ? "Google" : "Microsoft";

    return <LoginFlowLayout
        heading={t("sci:auth.loginFlow.ssoLoginFailed.heading", { provider })}
        actions={<>
            <Button color="solid" block onClick={() => navigate("/login")}>{t("sci:auth.loginFlow.logIn.tryDifferentWay")}</Button>
            <Button color="keyline" block onClick={() => navigate(-1)}>{t("sci:auth.loginFlow.goBack")}</Button>
        </>}
    >
        <p>{t("sci:auth.loginFlow.ssoLoginFailed.noAccount", { provider })}</p>
        <p><Trans
            i18nKey="sci:auth.loginFlow.ssoLoginFailed.oldAccount"
            values={{ provider }}
            components={{ strong: <strong /> }}
        /></p>
        <p>{t("sci:auth.loginFlow.ssoLoginFailed.recommendation")}</p>
    </LoginFlowLayout>;
};

const GenericError = ({ state }: { state?: State }) => <>
    <h2 className="h3">
        {state?.errorMessage || ""}
    </h2>
    <p>
        An error occurred while attempting to log in.
        <br />
        You may want to return to the <Link to="/"> home page</Link> and try again, {" "}
        check <Link to="/support/student/troubleshooting#login_issues">this FAQ</Link>,
        or <ContactUs /> if this keeps happening.
    </p>
</>;

const AccountNotLinked  = ({ state }: { state?: State }) => {
    const provider = state?.provider === 'google' ? "Google" : "Microsoft";

    return <>
        <h2 className="h3">You don&apos;t use this {provider} account to log in</h2>
        <p>
            We&apos;ve found an {SITE_TITLE_SHORT} account with the email address from this {provider} account. However,
            the {SITE_TITLE_SHORT} account isn&apos;t configured to allow access to this {provider} account. You&apos;ve either not
            enabled sign-in with {provider} on your {SITE_TITLE_SHORT} account, or you used a different {provider} account to log
            in.
        </p>
        <ul>
            <li>
                If you&apos;ve not yet enabled sign-in with {provider}, first log in with another method (e.g. email and
                password). Then, on <Link to="/account#security" aria-label="My Account link">{siteSpecific(
                    "My Account", "your Account page")}</Link>, on &quot;Security&quot;, next to &quot;{provider}&quot;, click &quot;Link&quot;.
                <SSOLink> Read more about signing in with {provider}.</SSOLink>
            </li>
            <li>
                If you&apos;d like to switch which {provider} account you log in with, follow the same instructions, but
                on the <Link to="/account#security" aria-label="My Account link">My Account</Link> page, click
                &quot;Unlink&quot; on any old {provider} account first.
            </li>
        </ul>
        <p>If you need more help signing in, <ContactUs/>.</p>
    </>;
};

const ConsentMissingMicrosoft = () => <>
    <h2 className="h3">We need your consent</h2>
    <p>
        If you&apos;d like to use your Microsoft account for signing in to {SITE_TITLE_SHORT}, you need to let us read your name and 
        email address from your Microsoft account.
    </p>
    <p>
        If you&apos;re using a school account and you&apos;re the first person using {SITE_TITLE_SHORT} from your school, your
        IT department may need to pre-approve {SITE_TITLE_SHORT} before you can consent. <SSOLink>Read more about signing in with Microsoft.</SSOLink>
    </p>
    <p>If you need more help signing in, <ContactUs />.</p>
</>;

const SSOLink = ({ children }: { children: ReactNode}) => isPhy && 
    <Link to="/pages/single_sign_on" aria-label="Link to Single Sign-On documentation">{children}</Link>;

const ContactUs = () => <Link to="/contact" aria-label="Link to contact form">contact us</Link>;
