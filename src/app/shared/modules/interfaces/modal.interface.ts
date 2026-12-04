import { OutputEmitterRef } from "@angular/core";
import { AlertType } from "../types/alert-type";

export interface IModal {
    errorMsg: string,
    isPasswordChange: boolean, 
    isLogOut: boolean, 
    isOpenModal: boolean,
    alertType: AlertType | null,
}