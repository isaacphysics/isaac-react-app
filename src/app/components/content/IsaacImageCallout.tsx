import React from "react";
import {IsaacImageCalloutDTO} from "../../../IsaacApiTypes";
import {apiHelper} from "../../services";
import {IsaacContentValueOrChildren} from "./IsaacContentValueOrChildren";

interface IsaacImageCalloutProps {
    doc: IsaacImageCalloutDTO;
}

export const IsaacImageCallout = ({doc}: IsaacImageCalloutProps) => {
    const {image} = doc;
    const path = image?.src && apiHelper.determineImageUrl(image.src);

    return <div className="image-callout">
        {path && <img src={path} alt={image?.altText ?? ""} />}
        <div>
            <IsaacContentValueOrChildren encoding={doc.encoding} value={doc.value}>
                {doc.children}
            </IsaacContentValueOrChildren>
        </div>
    </div>;
};
