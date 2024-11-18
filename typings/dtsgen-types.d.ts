declare interface PlantInfoDetails {
    /**
     * example:
     * cultivar
     */
    Cultivar: string;
    /**
     * example:
     * cultivar
     */
    Genus: string;
    WhatWhen: WhatWhenPlantInfo[];
}
declare interface PlantInfoItem {
    /**
     * example:
     * genus/cultivar
     */
    name: string;
}
declare interface PlantTagActivities {
    Date: string;
    Description: string;
}
declare interface PlantTagDetails {
    Username: string;
    Tag: string;
    CurrentPlantTag: string;
    Activities: PlantTagActivities[];
}
declare interface UnauthorizedInfo {
    Reason: string;
}
declare interface User {
    /**
     * example:
     * test
     */
    Username: string;
    /**
     * example:
     * Test User
     */
    FullName: string;
    /**
     * example:
     * test@test.com
     */
    Email: string;
    Roles: string[];
}
declare interface WhatWhenPlantInfo {
    DateFrom: string;
    DateTo: string;
    Description: string;
}
declare namespace Parameters {
    export type Cultivar = string;
    export type Genus = string;
}
declare interface QueryParameters {
    genus: Parameters.Genus;
    cultivar: Parameters.Cultivar;
}
declare namespace Responses {
    export type $200 = PlantInfoDetails;
    export interface $404 {
        /**
         * example:
         * Not found
         */
        Message: string;
    }
}
declare type RequestBody = PlantInfoDetails;
declare namespace Responses {
    export interface $201 {
        /**
         * example:
         * Not found
         */
        Message: string;
    }
    export interface $400 {
        /**
         * example:
         * Not found
         */
        Message: string;
    }
    export type $401 = UnauthorizedInfo;
}
declare namespace Responses {
    export type $200 = PlantInfoItem[];
}
declare namespace Parameters {
    export type Tag = string;
    export type Username = string;
}
declare interface QueryParameters {
    username: Parameters.Username;
    tag: Parameters.Tag;
}
declare namespace Responses {
    export type $200 = PlantTagDetails;
    export type $401 = UnauthorizedInfo;
    export interface $404 {
        /**
         * example:
         * Not found
         */
        Message: string;
    }
}
declare type RequestBody = PlantTagDetails;
declare namespace Responses {
    export interface $201 {
        /**
         * example:
         * Created
         */
        Message: string;
    }
    export interface $400 {
        /**
         * example:
         * Not found
         */
        Message: string;
    }
    export type $401 = UnauthorizedInfo;
}
declare namespace Responses {
    export type $200 = User[];
    export type $401 = UnauthorizedInfo;
    export interface $404 {
        /**
         * example:
         * Not found
         */
        Message: string;
    }
}
declare interface RequestBody {
    /**
     * example:
     * test
     */
    Username: string;
    /**
     * example:
     * Test User
     */
    FullName: string;
    /**
     * example:
     * test@test.com
     */
    Email: string;
    Roles: string[];
}
declare namespace Responses {
    export interface $201 {
        /**
         * example:
         * Not found
         */
        Message: string;
    }
    export interface $400 {
        /**
         * example:
         * Not found
         */
        Message: string;
    }
    export type $401 = UnauthorizedInfo;
}
