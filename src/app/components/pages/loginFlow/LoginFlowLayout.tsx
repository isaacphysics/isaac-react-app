import React, {ReactNode, useEffect} from "react";
import {Container} from "reactstrap";
import {Link} from "react-router-dom";
import classNames from "classnames";
import {TitleAndBreadcrumb} from "../../elements/TitleAndBreadcrumb";
import {SITE_TITLE} from "../../../services";

export type LoginFlowIllustration = "default" | "welcome" | "success";

const ILLUSTRATIONS: Record<LoginFlowIllustration, string> = {
    default: "/assets/phy/decor/login/login-bg.webp",
    welcome: "/assets/phy/decor/login/login-welcome.webp",
    success: "/assets/phy/decor/login/login-success.webp",
};

export const NeedHelpSigningInLink = () =>
    <Link className="login-flow-help-link" to="/support/student/general#create_account">Need help signing in?</Link>;

interface LoginFlowLayoutProps {
    heading: ReactNode;
    /** Used for the document title; defaults to the heading if it is a string. */
    documentTitle?: string;
    illustration?: LoginFlowIllustration;
    children?: ReactNode;
    /** Buttons pinned to the bottom of the right-hand panel. */
    actions?: ReactNode;
    hideHelpLink?: boolean;
    headingRef?: React.Ref<HTMLHeadingElement>;
    headingClassName?: string;
}

/**
 * Shared two-panel card used by every page of the (Isaac) log in and sign up flow: an illustration on the left and
 * the page's content on the right, under a "Welcome to Isaac" title bar.
 */
export const LoginFlowLayout = ({heading, documentTitle, illustration = "default", children, actions, hideHelpLink, headingRef, headingClassName}: LoginFlowLayoutProps) => {
    const title = documentTitle ?? (typeof heading === "string" ? heading : undefined);

    useEffect(() => {
        if (title) {
            document.title = `${title} – ${SITE_TITLE}`;
        }
    }, [title]);

    return <Container className="mb-2">
        <TitleAndBreadcrumb currentPageTitle={`Welcome to ${SITE_TITLE}`} icon={{type: "icon", icon: "icon-account"}} />
        <div className="login-flow-container">
            <div className="login-flow-card">
                <div
                    className={classNames("login-flow-illustration", `login-flow-illustration-${illustration}`)}
                    style={{backgroundImage: `url('${ILLUSTRATIONS[illustration]}')`}}
                    aria-hidden="true"
                />
                <div className="login-flow-content">
                    <h1 className={classNames("login-flow-heading", headingClassName)} ref={headingRef} tabIndex={-1}>{heading}</h1>
                    <div className="login-flow-body">
                        {children}
                    </div>
                    {actions && <div className="login-flow-actions">
                        {actions}
                    </div>}
                    {!hideHelpLink && <div className="d-flex justify-content-end mt-3">
                        <NeedHelpSigningInLink />
                    </div>}
                </div>
            </div>
        </div>
    </Container>;
};
