import { Permission } from "../interfaces/permission.interface";
import { PermissionItem } from "../interfaces/permission-item.interface";

export abstract class PermissionMapper {
    static mapPermissionItemToPermission(item: PermissionItem): Permission {
        return {
            module: item.moduleName,
            type: item.permissionType.split(''),
        }
    }

    static mapPermissionItemToPermissionArray(items: PermissionItem[]): Permission[] {
        return items.map(item => PermissionMapper.mapPermissionItemToPermission(item));
    }
}