import {DragAndDropRegionContext} from "../../../../../IsaacAppTypes";
import ReactDOM from "react-dom";
import React, {useContext, useEffect, useRef, useState} from "react";
import {Dropdown, DropdownItem, DropdownMenu, DropdownToggle} from "reactstrap";
import {useDroppable} from "@dnd-kit/core";
import classNames from "classnames";
import {CLOZE_DROP_ZONE_ID_PREFIX, NULL_CLOZE_ITEM, isDefined} from "../../../../services";
import { Markup } from "..";
import DropZoneItem from "../../DnDItem";
import { Spacer } from "../../Spacer";
import { useTranslation } from "react-i18next";

interface InlineDropRegionProps {
    divId: string;
    zoneId: string | number;
    emptyWidth?: string; // the width of the drop zone **when empty** – when filled the content determines the width
    emptyHeight?: string; // as above for height
    rootElement?: HTMLElement;
    skipPortalling?: boolean;
    boxAlign?: "left" | "center" | "right";
    altText?: string;
}

// Inline droppables rendered for each registered drop region
function InlineDropRegion({divId, zoneId, emptyWidth, emptyHeight, rootElement, skipPortalling, boxAlign, altText}: InlineDropRegionProps) {
    const { t } = useTranslation();
    const dropRegionContext = useContext(DragAndDropRegionContext);
    const [isOpen, setIsOpen] = useState<boolean>(false);
    const droppableId = CLOZE_DROP_ZONE_ID_PREFIX + zoneId;
    const dropdownItems = dropRegionContext?.allItems ?? [];
    const nonSelectedItemIds = (dropRegionContext?.nonSelectedItems ?? []).map(item => item.id);
    dropRegionContext?.zoneIds.add(divId);

    useEffect(() => {
        // Register with the current cloze question on first render
        switch (dropRegionContext?.questionType) {
            case "isaacClozeQuestion":
                dropRegionContext?.register(droppableId, zoneId as number);
                break;
            case "isaacDragAndDropQuestion":
                dropRegionContext?.register(droppableId, zoneId as string);
                break;
        }
    // eslint-disable-next-line @eslint-react/exhaustive-deps
    }, []);

    const item = dropRegionContext ? dropRegionContext.inlineDropValueMap[droppableId] : undefined;

    // Only show if this drop zone is correct or not if it contains an item, and the validation entry in the map
    // applies to this particular item
    const isCorrect = item && dropRegionContext && dropRegionContext.dropZoneValidationMap[droppableId]?.itemId === item.id
        ? dropRegionContext.dropZoneValidationMap[droppableId]?.correct
        : undefined;

    const droppableTarget = rootElement?.querySelector(`#${divId}`);

    const {isOver, setNodeRef} = useDroppable({
        id: droppableId,
        data: { type: "drop-zone", itemId: item?.replacementId }
    });

    const height = (item || !emptyHeight) ? "auto" : emptyHeight;
    // Ada buttons have a fixed width that needs to be overriden
    const width = (item || !emptyWidth) ? "auto" : emptyWidth;

    const draggableDropZone = <span
        style={{
            minHeight: height,
            minWidth: width,
            // Only apply justifyContent if boxAlign is defined (figure drop zones), otherwise empty
            ...(boxAlign ? {justifyContent: boxAlign === "right" ? "flex-end" : boxAlign === "center" ? "center" : "flex-start"} : {})
        }}
        className={classNames(boxAlign ? "d-flex" : "d-inline-block", "cloze-drop-zone align-middle", !item && `rounded bg-inline-question border ${isOver ? "border-dark" : "border-light"}`)}
        ref={setNodeRef}
    >
        {item
            ? <DropZoneItem item={item} id={item.replacementId as string} isCorrect={isCorrect} type={"drop-zone"} overrideOver={isOver}/>
            : <>&nbsp;<span className={"visually-hidden"}>{altText || t("questions:markup.inlineDropZone.ariaLabel")}</span></>
        }
    </span>;

    const zoneRef = useRef<HTMLDivElement>(null);

    const dropdownZone = <Dropdown
        isOpen={isOpen}
        toggle={() => {setIsOpen(!isOpen);}}
        className="cloze-dropdown"
    >
        <DropdownToggle className={classNames("py-1 px-3 bg-white text-black", {"empty": !item, "pe-2": isDefined(isCorrect) || !item})} color="blank" style={{minHeight: height, width: width}} innerRef={zoneRef}>
            <div className={classNames("d-flex cloze-item feedback-zone", {"feedback-showing": isDefined(isCorrect)})}>
                <span className={"visually-hidden"}>{item?.altText ?? item?.value ?? "cloze item without a description"}</span>
                <span aria-hidden={true}>
                    <Markup trusted-markup-encoding={"html"}>
                        {item?.value ?? ""}
                    </Markup>
                </span>
                <Spacer />
                {isDefined(isCorrect) && <div className={"feedback-box"}>
                    <span className={classNames("feedback", isCorrect ? "correct" : "incorrect")}>{isCorrect ? "✔" : "✘"}</span>
                </div>}
                {!item && <i className={classNames("icon icon-chevron-down icon-dropdown-180", {"active": isOpen})} aria-hidden="true"/>}
            </div>
        </DropdownToggle>
        <DropdownMenu container={zoneRef.current?.closest(".question-content") as HTMLElement || "body"} end>
            {/* Dummy option added to clear selection */}
            <DropdownItem
                data-unit={'None'}
                onClick={() => {dropRegionContext?.onSelect(NULL_CLOZE_ITEM, droppableId, true);}}
            >
                <span className="fst-italic">{t("questions:markup.inlineDropZone.clearButton")}</span>
            </DropdownItem>
            {dropdownItems.map((item, i) => {
                return <DropdownItem key={i}
                    className={!nonSelectedItemIds.includes(item.id) ? "invalid" : ""}
                    data-unit={item || 'None'}
                    onClick={nonSelectedItemIds.includes(item.id) ? (() => {dropRegionContext?.onSelect(item, droppableId, false);}) : undefined}
                >
                    <Markup trusted-markup-encoding={"html"}>
                        {item.value ?? ""}
                    </Markup>
                </DropdownItem>;
            })}
        </DropdownMenu>
    </Dropdown>;

    if (dropRegionContext && droppableTarget) {
        const result = dropRegionContext?.dragAndDropEnabled ? draggableDropZone : dropdownZone;
        return skipPortalling ? result : ReactDOM.createPortal(result, droppableTarget);
    }
    return null;
}
export default InlineDropRegion;
