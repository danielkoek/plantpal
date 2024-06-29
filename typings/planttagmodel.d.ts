declare type PlantTagModel = {
  Username: string;
  Tag: string;
  CurrentPlantTag: string;
  Activities: Array<PlantTagActivities>;
};
declare type PlantTagActivities = {
  Date: Date;
  Description: string;
};

declare type PlantInfoModel = {
  // common name, eg red barron
  Cultivar: string;
  // not latin name, so onion not allium for the moment
  Genus: string;
  WhatWhen: Array<WhatWhenPlantInfo>;
};
// sow then and then, pot on then and then etc.
declare type WhatWhenPlantInfo = {
  DateFrom: Date;
  DateTo: Date;
  Description: string;
};
