import React, { memo } from "react";
import { StateSuburbLayer } from "../StateSuburbLayer";
import { StateSuburbMapProps } from "../StateSuburbMapProps";

export const NTMap = memo(function NTMap(props: StateSuburbMapProps) {
  return <StateSuburbLayer stateCode="NT" {...props} />;
});
