import React, {ReactNode, useEffect} from "react";
import {Container} from "reactstrap";
import {Link} from "react-router-dom";
import classNames from "classnames";
import {TitleAndBreadcrumb} from "../../elements/TitleAndBreadcrumb";
import {SITE_TITLE} from "../../../services";
import {useTranslation} from "react-i18next";

export type LoginFlowIllustration = "default" | "welcome" | "success";

const ILLUSTRATION_OVERLAYS: Record<LoginFlowIllustration, string | undefined> = {
    default: undefined,
    welcome: "/assets/phy/decor/login/welcome.svg",
    success: "/assets/phy/decor/login/tick.svg",
};

export const NeedHelpSigningInLink = ({to = "/support/student/general#create_account"}: {to?: string}) => {
    const {t} = useTranslation();
    return <Link className="login-flow-help-link" to={to}>{t("sci:auth.loginFlow.needHelp")}</Link>;
};

interface LoginFlowLayoutProps {
    heading: ReactNode;
    documentTitle?: string;
    illustration?: LoginFlowIllustration;
    children?: ReactNode;
    actions?: ReactNode;
    hideHelpLink?: boolean;
    helpLinkTo?: string;
    headingRef?: React.Ref<HTMLHeadingElement>;
    headingClassName?: string;
}

export const LoginFlowLayout = ({heading, documentTitle, illustration = "default", children, actions, hideHelpLink, helpLinkTo, headingRef, headingClassName}: LoginFlowLayoutProps) => {
    const {t} = useTranslation();
    const title = documentTitle ?? (typeof heading === "string" ? heading : undefined);

    useEffect(() => {
        if (title) {
            document.title = `${title} – ${SITE_TITLE}`;
        }
    }, [title]);

    return <Container className="mb-2">
        <TitleAndBreadcrumb currentPageTitle={t("sci:auth.loginFlow.pageTitle", {siteTitle: SITE_TITLE})} icon={{type: "icon", icon: "icon-account"}} />
        <div className="login-flow-container">
            <div className="login-flow-card">
                <div className={classNames("login-flow-illustration", `login-flow-illustration-${illustration}`)} aria-hidden="true">
                    {ILLUSTRATION_OVERLAYS[illustration] && <img className="login-flow-illustration-overlay" src={ILLUSTRATION_OVERLAYS[illustration]} alt="" />}
                </div>
                <div className="login-flow-content">
                    <h1 className={classNames("login-flow-heading", headingClassName)} ref={headingRef} tabIndex={-1}>{heading}</h1>
                    <div className="login-flow-body">
                        {children}
                    </div>
                    {actions && <div className="login-flow-actions">
                        {actions}
                    </div>}
                    {!hideHelpLink && <div className="d-flex justify-content-end mt-3">
                        <NeedHelpSigningInLink to={helpLinkTo} />
                    </div>}
                </div>
            </div>
        </div>
    </Container>;
};
