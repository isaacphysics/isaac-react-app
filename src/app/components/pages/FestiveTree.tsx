import React, {useEffect, useRef, useState} from "react";
import StyledToggle from "../elements/inputs/StyledToggle";
import {Link, useNavigate} from "react-router-dom";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import { PageContainer } from "../elements/layout/PageContainer";
import { GenericPageSidebar } from "../elements/sidebar/GenericPageSidebar";
import { PageFragment } from "../elements/PageFragment";
import { AccessibilityTags } from "../elements/ContentPropertyTags";
import classNames from "classnames";

interface DoorLabel {
    title: string;
    classes: string[];
}

interface TextDoor extends DoorLabel {
    day: number;
    href: string;
    active: boolean;
    preview: boolean;
}

export const FestiveTree = () => {
    const navigate = useNavigate();
    const [textOnly, setTextOnly] = useState(false);
    const [textDoors, setTextDoors] = useState<TextDoor[]>([]);
    const [snowflakes] = useState<{[key: `--${string}`]: string}[]>(() => Array.from({length: 22}, (_, i) => ({
        "--x": `${(i + Math.random()) * 100 / 22}%`, "--s": `${5 + Math.random() * 9}px`,
        "--o": String(0.45 + Math.random() * 0.5), "--d": `${6 + Math.random() * 6}s`,
        "--delay": `${Math.random() * 6}s`,
    })));
    const [selectedDoor, setSelectedDoor] = useState<DoorLabel | null>(null);
    const treeRef = useRef<HTMLDivElement>(null);
    const doorTitlesRef = useRef(new Map<HTMLElement, string>());

    useEffect(function updateDoorLabel() {
        const container = treeRef.current;
        if (!container) {
            return;
        }

        let previouslySelectedDoor: HTMLElement | null = null;
        const findDoorAndUpdateLabel = (target: EventTarget | null) => {
            const door = target instanceof Element ? target.closest<HTMLElement>(".day") : null;

            if (door && container.contains(door) && door.classList.contains("active") && door !== previouslySelectedDoor) {
                previouslySelectedDoor = door;
                setSelectedDoor({title: door.dataset.title || doorTitlesRef.current.get(door) || "", classes: Array.from(door.classList)});
            }
        };

        const onHover = (event: PointerEvent) => {
            findDoorAndUpdateLabel(event.target);
        };
        const onFocus = (event: FocusEvent) => {
            findDoorAndUpdateLabel(event.target);
        };

        container.addEventListener("pointerover", onHover);
        container.addEventListener("focusin", onFocus);
        return () => {
            container.removeEventListener("pointerover", onHover);
            container.removeEventListener("focusin", onFocus);
        };
    }, []);

    useEffect(function navigateDoorLinks() {
        const container = treeRef.current;
        if (!container) {
            return;
        }

        const onClick = (event: MouseEvent) => {
            const link = event.target instanceof Element
                ? event.target.closest<HTMLAnchorElement>("a.day.active")
                : null;
            if (!link || !container.contains(link) || event.button !== 0 ||
                event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
                return;
            }

            event.preventDefault();
            const url = new URL(link.href);
            void navigate(url.pathname + url.search + url.hash);
        };

        container.addEventListener("click", onClick);
        return () => container.removeEventListener("click", onClick);
    }, [navigate]);

    useEffect(function updateActiveDays() {
        const container = treeRef.current;
        if (!container) {
            return;
        }

        // Keep titles across effect restarts after inactive door attributes have been removed.
        const doorTitles = doorTitlesRef.current;

        const setPassedDaysActive = () => {
            // Ignore mutations caused by our own door injection.
            observer.disconnect();
            // const today = new Date();
            // Keep all days open until March to allow overflow from students doing questions late
            // Otherwise keep all days closed until that day in December
            const todaysDay = 25; //today.getMonth() < 3 ? 25 : today.getMonth() < 11 ? 0 : today.getDate();

            const questions: TextDoor[] = [];
            container.querySelectorAll<HTMLElement>(".day").forEach(originalDoor => {
                let door = originalDoor;
                const dayClass = Array.from(door.classList).find(name => /^day-([1-9]|1[0-9]|2[0-5])$/.test(name));
                if (!dayClass) {
                    return;
                }

                const day = Number(dayClass.slice(4));
                const active = day <= todaysDay;
                const preview = day === todaysDay + 1;
                const href = active ? door.getAttribute("href") || "" : "";
                const title = door.dataset.title || doorTitles.get(door) || "";
                if (!active && door.localName === "a") {
                    const replacement = document.createElement("span");
                    Array.from(door.attributes).forEach(attribute => {
                        if (attribute.name !== "href") {
                            replacement.setAttribute(attribute.name, attribute.value);
                        }
                    });
                    replacement.append(...Array.from(door.childNodes));
                    door.replaceWith(replacement);
                    door = replacement;
                }
                doorTitles.set(door, title);
                const childClasses = door.classList.contains("star")
                    ? ["glow", "shape", "num"]
                    : ["inside", "door"];
                door.replaceChildren(...childClasses.map(className => {
                    const child = document.createElement("span");
                    child.className = className;
                    child.setAttribute("aria-hidden", "true");
                    if (!["glow", "shape"].includes(className)) {
                        child.textContent = String(day);
                    }
                    return child;
                }));
                if (active && !door.hasAttribute("aria-label")) {
                    door.setAttribute("aria-label", `Day ${day}: ${title || day}`);
                } else if (!active) {
                    door.removeAttribute("data-title");
                    door.removeAttribute("aria-label");
                }

                door.classList.toggle("active", active);
                door.tabIndex = active ? 0 : -1;
                questions.push({
                    day: Number(dayClass.slice(4)),
                    title: active ? title : preview ? title + " (Coming soon)" : "Coming soon",
                    href,
                    classes: Array.from(door.classList),
                    active,
                    preview,
                });

                if (active) {
                    door.removeAttribute("aria-disabled");
                } else {
                    door.setAttribute("aria-disabled", "true");
                }
            });
            questions.sort((a, b) => a.day - b.day);
            setTextDoors(previous => JSON.stringify(previous) === JSON.stringify(questions) ? previous : questions);
            observer.observe(container, {childList: true, subtree: true});
        };

        // The fragment arrives asynchronously, so also update newly inserted doors.
        const observer = new MutationObserver(setPassedDaysActive);
        setPassedDaysActive();

        return () => {
            observer.disconnect();
        };
    }, []);

    const scrollStyledCheckboxIntoView = (event: React.FocusEvent<HTMLInputElement>) => {
        if (event.currentTarget.matches(":focus-visible")) {
            event.currentTarget.labels?.item(0)?.scrollIntoView({behavior: "smooth"});
        }
    };

    return <PageContainer className="festive-page"
        pageTitle={<TitleAndBreadcrumb
            currentPageTitle="Tree" 
            icon={{type: "icon", icon: "icon-generic"}}
        />}
        sidebar={<GenericPageSidebar/>}
    >
        <div className="d-flex justify-content-end my-3">
            <StyledToggle 
                falseLabel="Tree" trueLabel="Text only" aria-label="Text-only mode"
                checked={textOnly} onChange={event => setTextOnly(event.currentTarget.checked)} 
            />
        </div>
        <PageFragment fragmentId="tree_toptext" />
        <ol className={classNames("festive-text-list", {"d-none": !textOnly})}>
            {textDoors.map(door => <li key={door.day} className={door.active ? undefined : "text-muted"}>
                <span>Day {door.day}: </span>
                {door.active
                    ? <Link to={door.href}>{door.title}</Link>
                    : <span aria-disabled="true">{door.title}</span>}
                {(door.active || door.preview) && <AccessibilityTags tags={door.classes} tagClassName="ms-1 mb-n1" />}
            </li>)}
        </ol>
        <div className={classNames("festive-tree-controls", {"d-none": textOnly})}>
            <input type="checkbox" id="festive-snow" className="snow-toggle" onFocus={scrollStyledCheckboxIntoView} />
            <input type="checkbox" id="festive-lights" className="lights-toggle" onFocus={scrollStyledCheckboxIntoView} />
            <div className="tree" ref={treeRef}>
                <div className="tree-shapes">
                    {Array.from({length: 6}, (_, i) => <React.Fragment key={i}>
                        <span className={`branch branch-${i+1}`} aria-hidden="true" />
                        <span className={`lights branch-${i+1}`} aria-hidden="true" />
                    </React.Fragment>)}
                    <label htmlFor="festive-snow" className="trunk">
                        <span className="visually-hidden">Toggle snow</span>
                    </label>
                    <span className="pot" aria-hidden="true" />
                </div>
                <PageFragment fragmentId={"tree_days"}/>
                <label htmlFor="festive-lights" className="bauble">
                    <span className="visually-hidden">Toggle fairy lights</span>
                </label>
            </div>
            <div className="tag">
                {selectedDoor?.title || "Pick a door"}
                <AccessibilityTags tags={selectedDoor?.classes} tagClassName="ms-1 mb-n2" />
            </div>
            <div className="snowfall" aria-hidden="true">
                {snowflakes.map((style, index) => <div key={index} className="flake" style={style} />)}
            </div>
        </div>
    </PageContainer>;
};
