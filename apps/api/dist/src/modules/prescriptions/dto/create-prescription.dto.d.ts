export declare class MedicineItemDto {
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
}
export declare class CreatePrescriptionDto {
    medicines: MedicineItemDto[];
    instructions?: string;
}
