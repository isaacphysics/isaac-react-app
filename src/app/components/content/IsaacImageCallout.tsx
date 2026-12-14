import React from "react";
import {apiHelper} from "../../services";
import {IsaacContentValueOrChildren} from "./IsaacContentValueOrChildren";
import {IsaacImageCalloutDTO} from "../../../IsaacApiTypes";

export const IsaacImageCallout = ({doc}: {doc: IsaacImageCalloutDTO}) => {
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
