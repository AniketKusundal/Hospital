import {
    collection,
    getDocs,
    query,
    where,
    writeBatch,
    doc,
    serverTimestamp,
    getDoc
} from 'firebase/firestore';
import { db } from '../config/firebase';
import ExcelJS from 'exceljs';

const COLLECTIONS = ['patients', 'employees', 'appointments', 'visits', 'admissions', 'expenses'];

/**
 * Export all hospital data to a JSON object
 * @param {string} hospitalId
 * @returns {Promise<Object>} JSON object containing all data
 */
export const exportHospitalData = async (hospitalId) => {
    try {
        const data = {
            metadata: {
                hospitalId,
                exportDate: new Date().toISOString(),
                version: '2.0' // Version 2.0 for hospital-centric structure
            }
        };

        // Get Hospital Info
        const hospitalInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/hospitalInfo`, 'data'));
        if (hospitalInfoDoc.exists()) {
            data.hospitalInfo = hospitalInfoDoc.data();
        }

        // Get Admin Info
        const adminInfoDoc = await getDoc(doc(db, `hospitals/${hospitalId}/adminInfo`, 'data'));
        if (adminInfoDoc.exists()) {
            data.adminInfo = adminInfoDoc.data();
        }

        // Fetch data from each subcollection in parallel
        const promises = COLLECTIONS.map(async (collectionName) => {
            const q = query(collection(db, `hospitals/${hospitalId}/${collectionName}`));
            const snapshot = await getDocs(q);
            return {
                name: collectionName,
                docs: snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }))
            };
        });

        const results = await Promise.all(promises);

        results.forEach(result => {
            data[result.name] = result.docs;
        });

        return data;
    } catch (error) {
        console.error('Export data error:', error);
        throw error;
    }
};

/**
 * Download data as a JSON file
 * @param {Object} data
 * @param {string} filename
 */
export const downloadDataAsJson = (data, filename) => {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `hospital_data_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

/**
 * Download data as an Excel file
 * @param {Object} data - The JSON data object
 * @param {string} filename
 */
export const downloadDataAsExcel = async (data, filename) => {
    const workbook = new ExcelJS.Workbook();

    // Hospital Info Sheet
    if (data.hospitalInfo) {
        const worksheet = workbook.addWorksheet('Hospital Info');
        const hospitalData = [data.hospitalInfo];

        if (hospitalData.length > 0) {
            const headers = Object.keys(hospitalData[0]);
            worksheet.addRow(headers);
            hospitalData.forEach(item => {
                worksheet.addRow(headers.map(header => item[header]));
            });
        }
    }

    // Create a sheet for each collection
    COLLECTIONS.forEach(collectionName => {
        const sheetData = data[collectionName] || [];

        const safeData = sheetData.map(item => {
            // Basic strict sanitization/conversion for Excel
            const newItem = { ...item };
            // Convert Firestore Timestamps to Date strings if possible
            Object.keys(newItem).forEach(key => {
                if (newItem[key] && typeof newItem[key] === 'object' && newItem[key].seconds) {
                    newItem[key] = new Date(newItem[key].seconds * 1000).toISOString().split('T')[0];
                }
            });
            return newItem;
        });

        if (safeData.length > 0) {
            const worksheet = workbook.addWorksheet(collectionName.charAt(0).toUpperCase() + collectionName.slice(1));
            const headers = Object.keys(safeData[0]);
            worksheet.addRow(headers);
            safeData.forEach(item => {
                worksheet.addRow(headers.map(header => item[header]));
            });
        }
    });

    // Generate buffer and download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `hospital_data_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};


/**
 * Import hospital data from JSON object
 * @param {Object} data
 * @param {string} targetHospitalId
 * @returns {Promise<Object>} Result stats
 */
export const importHospitalData = async (data, targetHospitalId) => {
    if (!data || !data.metadata) {
        throw new Error('Invalid backup file format');
    }

    try {
        let totalimported = 0;
        let batchInfo = {
            count: 0,
            batch: writeBatch(db)
        };

        const commitBatch = async () => {
            if (batchInfo.count > 0) {
                await batchInfo.batch.commit();
                batchInfo = {
                    count: 0,
                    batch: writeBatch(db)
                };
            }
        };

        // Import Hospital Info if present (optional update)
        if (data.hospitalInfo) {
            const docRef = doc(db, `hospitals/${targetHospitalId}/hospitalInfo`, 'data');
            batchInfo.batch.set(docRef, { ...data.hospitalInfo, importedAt: serverTimestamp() }, { merge: true });
            batchInfo.count++;
        }

        // Import subcollections
        for (const collectionName of COLLECTIONS) {
            const documents = data[collectionName] || [];

            for (const docData of documents) {
                // Prepare doc ref under target hospital subcollection
                const docId = docData.id;
                const docRef = doc(db, `hospitals/${targetHospitalId}/${collectionName}`, docId);

                // Clean data: remove id from body if present
                // We DON'T filter by hospitalId anymore because we are placing it IN the hospital path
                const { id, hospitalId, ...restData } = docData;
                const cleanData = {
                    ...restData,
                    hospitalId: targetHospitalId, // Keep it in data just in case, but path is primary
                    importedAt: serverTimestamp()
                };

                // Add to batch
                batchInfo.batch.set(docRef, cleanData, { merge: true });
                batchInfo.count++;
                totalimported++;

                // Commit if batch is full (500 limit)
                if (batchInfo.count >= 450) { // Safety margin
                    await commitBatch();
                }
            }
        }

        // Commit remaining
        await commitBatch();

        return { success: true, count: totalimported };

    } catch (error) {
        console.error('Import data error:', error);
        throw error;
    }
};
