import React, { memo } from "react";
import { StateSuburbLayer } from "../StateSuburbLayer";
import { StateSuburbMapProps } from "../StateSuburbMapProps";

export const VICMap = memo(function VICMap(props: StateSuburbMapProps) {
  return <StateSuburbLayer stateCode="VIC" {...props} />;
});
