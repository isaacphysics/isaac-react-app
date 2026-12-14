import React, {useState} from "react";
import {Accordion} from "../Accordion";
import {
    useRecordUserEventAttendanceMutation
} from "../../../state";
import {atLeastOne, isEventLeader, sortOnPredicateAndReverse} from "../../../services";
import {EventBookingDTO, UserSummaryWithEmailAddressDTO} from "../../../../IsaacApiTypes";
import {DateString} from "../DateString";
import {AugmentedEvent, PotentialUser, UserSchoolLookup} from "../../../../IsaacAppTypes";
import { Table, Button, Input } from "reactstrap";
import { useTranslation } from "react-i18next";

function displayAttendanceAsSymbol(status?: string) {
    switch (status) {
        case "ATTENDED": return "✔️";
        case "ABSENT": return "❌";
        default: return "";
    }
}

interface EventAttendanceProps {
    user: PotentialUser;
    eventId: string;
    event: AugmentedEvent;
    eventBookings: EventBookingDTO[];
    userIdToSchoolMapping?: UserSchoolLookup;
}
export const EventAttendance = ({user, eventId, event, eventBookings, userIdToSchoolMapping}: EventAttendanceProps) => {
    const { t } = useTranslation();

    const [recordEventAttendance] = useRecordUserEventAttendanceMutation();

    const [sortPredicate, setSortPredicate] = useState("bookingDate");
    const [reverse, setReverse] = useState(true);
    const [familyNameFilter, setFamilyNameFilter] = useState("");

    function filterOnSurname(booking: EventBookingDTO) {
        return booking.userBooked && booking.userBooked.familyName !== undefined &&
            booking.userBooked.familyName.toLocaleLowerCase().includes(familyNameFilter.toLocaleLowerCase());
    }

    let canRecordAttendance = false;
    if (event.date) {
        const morningOfEvent = new Date(event.date);
        morningOfEvent.setUTCHours(0, 0);
        canRecordAttendance = morningOfEvent <= new Date();
    }

    return <>
        {canRecordAttendance && atLeastOne(eventBookings.length) && <Accordion id="record-event-attendance" index={0} disableIndexDisplay trustedTitle={t("events:events.attendance.title")} disabled={event.isCancelled && t("events:events.attendance.cancelledEventNotice")}>
            {isEventLeader(user) && <div className="bg-grey p-2 mb-3 text-center">
                {t("common:label.eventLeaderRestriction")}
            </div>}
            <div className="overflow-auto">
                <Table bordered className="mb-0 bg-white">
                    <thead>
                        <tr>
                            <th className="align-middle">
                                {t("common:table.actions")}
                            </th>
                            <th className="align-middle"><Button color="link" onClick={() => {setSortPredicate('bookingStatus'); setReverse(!reverse);}}>
                                {t("events:events.attendance.table.attendanceHeader")}
                            </Button></th>
                            <th className="align-middle">
                                <Button color="link" onClick={() => {setSortPredicate('userBooked.familyName'); setReverse(!reverse);}}>
                                    {t("common:table.name")}
                                </Button>
                                <Input className="w-auto" value={familyNameFilter} onChange={e => setFamilyNameFilter(e.target.value)} placeholder={t("events:events.attendance.table.surnameFilterPlaceholder")} />
                            </th>
                            <th className="align-middle">
                                {t("events:events.bookingsTable.jobYearGroup")}
                            </th>
                            <th className="align-middle">
                                {t("common:label.school")}
                            </th>
                            <th className="align-middle">
                                {t("events:events.bookingsTable.accountType")}
                            </th>
                            <th className="align-middle"><Button color="link" onClick={() => {setSortPredicate('userBooked.email'); setReverse(!reverse);}}>
                                {t("common:table.email")}
                            </Button></th>
                            <th className="align-middle"><Button color="link" onClick={() => {setSortPredicate('bookingDate'); setReverse(!reverse);}}>
                                {t("events:events.bookingsTable.bookingCreated")}
                            </Button></th>
                            <th className="align-middle"><Button color="link" onClick={() => {setSortPredicate('updated'); setReverse(!reverse);}}>
                                {t("events:events.bookingsTable.bookingUpdated")}
                            </Button></th>
                            <th className="align-middle">
                                {t("common:label.accessibilityRequirements")}
                            </th>
                            <th className="align-middle">
                                {t("events:events.attendance.table.medicalRequirementsHeader")}
                            </th>
                            <th className="align-middle">
                                {t("events:events.bookingsTable.emergencyName")}
                            </th>
                            <th className="align-middle">
                                {t("events:events.bookingsTable.emergencyPhone")}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {eventBookings.slice().sort(sortOnPredicateAndReverse(sortPredicate, reverse))
                            .filter(filterOnSurname)
                            .map(booking => {
                                const userBooked = booking.userBooked as UserSummaryWithEmailAddressDTO;
                                const additionalInformation = booking.additionalInformation;
                                const userSchool = booking.userBooked && userIdToSchoolMapping?.[booking.userBooked.id as number];

                                return <tr key={booking.bookingId}>
                                    <td className="align-middle">
                                        {booking.bookingStatus != 'ATTENDED' && <Button color="keyline" className="btn-sm mb-2"
                                            onClick={() => recordEventAttendance({eventId, userId: userBooked.id as number, attended: true})}
                                        >
                                            {t("events:events.attendance.markAttendedButton")}
                                        </Button>}
                                        {booking.bookingStatus != 'ABSENT' && <Button color="keyline" className="btn-sm mb-2"
                                            onClick={() => recordEventAttendance({eventId, userId: userBooked.id as number, attended: false})}
                                        >
                                            {t("events:events.attendance.markAbsentButton")}
                                        </Button>}
                                    </td>
                                    <td className="align-middle text-center">{displayAttendanceAsSymbol(booking.bookingStatus)}</td>
                                    <td className="align-middle">{userBooked.familyName}, {userBooked.givenName}</td>
                                    <td className="align-middle">{additionalInformation?.jobTitle || additionalInformation?.yearGroup || ""}</td>
                                    {(userSchool === undefined || !userSchool.schoolId) && <td className="align-middle">{userSchool ? userSchool.schoolName : ""}</td>}
                                    {userSchool && userSchool.schoolId && <td className="align-middle">{userSchool.schoolName}</td>} {/* In future can add link to school stats page */}
                                    <td className="align-middle">{userBooked.role}</td>
                                    <td className="align-middle">{userBooked.email}</td>
                                    <td className="align-middle"><DateString>{booking.bookingDate}</DateString></td>
                                    <td className="align-middle"><DateString>{booking.updated}</DateString></td>
                                    <td className="align-middle">{additionalInformation?.accessibilityRequirements || ""}</td>
                                    <td className="align-middle">{additionalInformation?.medicalRequirements || ""}</td>
                                    <td className="align-middle">{additionalInformation?.emergencyName || ""}</td>
                                    <td className="align-middle">{additionalInformation?.emergencyNumber || ""}</td>
                                </tr>;
                            })
                        }
                    </tbody>
                </Table>
            </div>
        </Accordion>}
    </>;
};
