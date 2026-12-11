import React from "react";
import { Link } from "react-router-dom";
import { Badge } from "reactstrap";
import { isDefined, PATHS } from "../../services";

interface MyIsaacLink {
    to: string;
    label: string;
    count?: number;
}

export const studentMyIsaacLinks = ({assignments, tests}: {assignments: number, tests: number}): MyIsaacLink[] => [
    {to: PATHS.MY_GAMEBOARDS, label: "My saved decks"},
    {to: PATHS.BOOKMARKS, label: "My bookmarks"},
    {to: PATHS.MY_ASSIGNMENTS, label: "My assignments", count: assignments},
    {to: PATHS.MY_TESTS, label: "My tests", count: tests},
    {to: PATHS.MY_PROGRESS, label: "My progress"},
];

export const teacherMyIsaacLinks = (isTutor: boolean): MyIsaacLink[] => [
    isTutor
        ? {to: "/tutor_features", label: "Tutor features"}
        : {to: "/teacher_features", label: "Teacher features"},
    {to: PATHS.MANAGE_GROUPS, label: "Manage groups"},
    {to: PATHS.GAMEBOARD_BUILDER, label: "Create a question deck"},
    {to: PATHS.MANAGE_ASSIGNMENTS, label: "Set / manage work"},
    {to: PATHS.ASSIGNMENT_PROGRESS, label: "Assignment progress"},
];

export const MyIsaacLinkContent = ({link}: {link: MyIsaacLink}) => <>
    {link.label}
    {isDefined(link.count) && link.count > 0 &&
        <Badge className="rounded-pill ms-2 h-max-content">{link.count > 99 ? "99+" : link.count}</Badge>
    }
</>;

export const MyIsaacDashboardPanel = ({links}: {links: MyIsaacLink[]}) => {
    return <div className="w-100 dashboard-panel">
        <h2 className="panel-title">More in My Isaac</h2>
        <div className="d-flex flex-column">
            {links.map(link => <Link key={link.to} to={link.to} className="panel-my-isaac-link">
                <MyIsaacLinkContent link={link} />
            </Link>)}
            <div className="section-divider"/>
            <Link to="/account" className="panel-my-isaac-link">
                My account
            </Link>
        </div>
    </div>;
};
