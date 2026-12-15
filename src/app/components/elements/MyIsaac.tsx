import React from "react";
import { Link } from "react-router-dom";
import { Badge } from "reactstrap";
import { isDefined, PATHS } from "../../services";
import { useTranslation } from "react-i18next";
import i18next from "i18next";

interface MyIsaacLink {
    to: string;
    label: string;
    count?: number;
}

export const studentMyIsaacLinks = ({assignments, tests}: {assignments: number, tests: number}): MyIsaacLink[] => [
    {to: PATHS.MY_GAMEBOARDS, label: i18next.t("sci:title.mySavedDecks")},
    {to: PATHS.BOOKMARKS, label: i18next.t("sci:title.myBookmarks")},
    {to: PATHS.MY_ASSIGNMENTS, label: i18next.t("sci:title.myAssignments"), count: assignments},
    {to: PATHS.MY_TESTS, label: i18next.t("sci:title.myTests"), count: tests},
    {to: PATHS.MY_PROGRESS, label: i18next.t("common:title.myProgress")},
];

export const teacherMyIsaacLinks = (isTutor: boolean): MyIsaacLink[] => [
    isTutor
        ? {to: "/tutor_features", label: i18next.t("sci:title.tutorFeatures")}
        : {to: "/teacher_features", label: i18next.t("sci:title.teacherFeatures")},
    {to: PATHS.MANAGE_GROUPS, label: i18next.t("common:button.manageGroups")},
    {to: PATHS.GAMEBOARD_BUILDER, label: i18next.t("sci:button.createQuestionDeck")},
    {to: PATHS.MANAGE_ASSIGNMENTS, label: i18next.t("sci:title.setManageWork")},
    {to: PATHS.ASSIGNMENT_PROGRESS, label: i18next.t("sci:title.assignmentProgress")},
];

export const MyIsaacLinkContent = ({link}: {link: MyIsaacLink}) => <>
    {link.label}
    {isDefined(link.count) && link.count > 0 &&
        <Badge className="rounded-pill ms-2 h-max-content">{link.count > 99 ? "99+" : link.count}</Badge>
    }
</>;

export const MyIsaacDashboardPanel = ({links}: {links: MyIsaacLink[]}) => {
    const { t } = useTranslation();

    return <div className="w-100 dashboard-panel">
        <h2 className="panel-title">{t("sci:dashboard.myIsaac.title")}</h2>
        <div className="d-flex flex-column">
            {links.map(link => <Link key={link.to} to={link.to} className="panel-my-isaac-link">
                <MyIsaacLinkContent link={link} />
            </Link>)}
            <div className="section-divider"/>
            <Link to="/account" className="panel-my-isaac-link">
                {t("sci:title.myAccount")}
            </Link>
        </div>
    </div>;
};
