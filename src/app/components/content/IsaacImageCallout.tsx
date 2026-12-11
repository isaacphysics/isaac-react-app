import React from "react";
import {IsaacImageCalloutDTO} from "../../../IsaacApiTypes";
import {apiHelper} from "../../services";
import {IsaacContentValueOrChildren} from "./IsaacContentValueOrChildren";
import {Markup} from "../elements/markup";

interface IsaacImageCalloutProps {
    doc: IsaacImageCalloutDTO;
}

export const IsaacImageCallout = ({doc}: IsaacImageCalloutProps) => {
    const {image} = doc;
    const path = image?.src && apiHelper.determineImageUrl(image.src);
    const img = path && <img className="image-callout-image" src={path} alt={image?.altText ?? ""} />;

    return <div className="image-callout">
        {img && <div className="image-callout-image-container">
            {image?.clickUrl ? <a href={image.clickUrl}>{img}</a> : img}
        </div>}
        <div className="image-callout-text">
            {doc.title && <h4 className="image-callout-title">
                <Markup encoding={"latex"}>{doc.title}</Markup>
            </h4>}
            <IsaacContentValueOrChildren encoding={doc.encoding} value={doc.value}>
                {doc.children}
            </IsaacContentValueOrChildren>
        </div>
    </div>;
};
