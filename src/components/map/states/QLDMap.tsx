import React, { memo } from "react";
import { StateSuburbLayer } from "../StateSuburbLayer";
import { StateSuburbMapProps } from "../StateSuburbMapProps";

export const QLDMap = memo(function QLDMap(props: StateSuburbMapProps) {
  return <StateSuburbLayer stateCode="QLD" {...props} />;
});
