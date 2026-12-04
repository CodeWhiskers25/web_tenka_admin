export default interface MenuI {
    id: string;
    title: string;
    route?: string;
    menus: MenuI[];
    icon?: string;
}