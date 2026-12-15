import React, {useEffect, useRef, useState} from "react";
import {Container} from "reactstrap";
import {AugmentedEvent, PotentialUser} from "../../../IsaacAppTypes";
import {EventBookingDTO} from "../../../IsaacApiTypes";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import {ADMIN_CRUMB, isDefined, isEventLeader, scrollVerticallyIntoView} from "../../services";
import {EventOverviews} from "../elements/panels/EventOverviews";
import {SelectedEventDetails} from "../elements/panels/SelectedEventDetails";
import {ManageExistingBookings} from "../elements/panels/ManageExistingBookings";
import {AddUsersToBooking} from "../elements/panels/AddUsersToBooking";
import {EventAttendance} from "../elements/panels/EventAttendance";
import {useAdminGetUserIdsSchoolLookupQuery, useGetEventBookingsQuery, useGetEventQuery} from "../../state";
import {skipToken} from "@reduxjs/toolkit/query";
import {combineQueries, pairResults, ShowLoadingQuery, withCurrentData} from "../handlers/ShowLoadingQuery";
import { useTranslation } from "react-i18next";

interface EventBookingPanelsProps {
    user: PotentialUser;
    eventId: string;
    event: AugmentedEvent;
    eventBookings: EventBookingDTO[];
}

const EventBookingPanels = ({user, eventId, event, eventBookings}: EventBookingPanelsProps) => {
    const eventBookingUserIds = eventBookings.map(booking => booking.userBooked && booking.userBooked.id).filter(isDefined);
    const {data: userIdToSchoolMapping} = useAdminGetUserIdsSchoolLookupQuery(eventBookingUserIds.length ? eventBookingUserIds : skipToken);

    return <>
        <div className="mb-3">
            <SelectedEventDetails event={event} />
        </div>
        <div>
            <ManageExistingBookings
                user={user} eventId={eventId} eventBookings={eventBookings}
                userIdToSchoolMapping={userIdToSchoolMapping}
            />
        </div>
        {!isEventLeader(user) && <div>
            <AddUsersToBooking event={event} eventBookingUserIds={eventBookingUserIds} />
        </div>}
        <div>
            <EventAttendance
                user={user} eventId={eventId} eventBookings={eventBookings}
                event={event} userIdToSchoolMapping={userIdToSchoolMapping}
            />
        </div>
    </>;
};

export const EventManager = ({user}: {user: PotentialUser}) => {
    const { t } = useTranslation();
    const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
    const selectedEventRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (selectedEventId !== null && selectedEventRef.current !== null) {
            scrollVerticallyIntoView(selectedEventRef.current);
        }
    }, [selectedEventId]);

    const eventQuery = withCurrentData(useGetEventQuery(selectedEventId ?? skipToken));
    const eventBookingsQuery = withCurrentData(useGetEventBookingsQuery(selectedEventId ?? skipToken));

    return  <Container>
        <TitleAndBreadcrumb intermediateCrumbs={[ADMIN_CRUMB]} currentPageTitle={t("events:events.admin.title")} icon={{type: "icon", icon: "icon-events"}}/>
        <div className="my-7">
            <EventOverviews user={user} setSelectedEventId={setSelectedEventId} />
            <div className="mt-3" ref={selectedEventRef}/>
            {selectedEventId !== null && <ShowLoadingQuery
                query={combineQueries(eventQuery, eventBookingsQuery, pairResults)}
                defaultErrorTitle={t("events:events.bookings.fetch.errorTitle")}
                maintainOnRefetch
                thenRender={([event, eventBookings]) =>
                    <EventBookingPanels user={user} eventId={selectedEventId} event={event} eventBookings={eventBookings} />
                }
            />}
        </div>
    </Container>;
};
