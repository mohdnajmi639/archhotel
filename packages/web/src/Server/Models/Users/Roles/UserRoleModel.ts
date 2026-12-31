import { DataTypes, Model, Sequelize } from "sequelize";

export class PermissionRoleModel extends Model {
    declare id: string;
}

export class UserRoleModel extends Model {
    declare userId: string;
    declare roleId: string;
}

export function initialize(sequelize: Sequelize) {
    PermissionRoleModel.init(
        {
            id: {
                type: DataTypes.STRING(255),
                primaryKey: true,
            },
        },
        {
            tableName: "permission_roles",
            sequelize,
        }
    );

    UserRoleModel.init(
        {
            userId: {
                type: DataTypes.CHAR(36),
                primaryKey: true,
            },
            roleId: {
                type: DataTypes.STRING(255),
                primaryKey: true,
            },
        },
        {
            tableName: "user_roles",
            sequelize,
        }
    );
}
