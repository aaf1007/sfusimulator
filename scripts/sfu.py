# Public academic, library and student areas. No staff, residential or plant records.
import json,requests
from pathlib import Path
url='https://services.arcgis.com/E5vyYQKPMX5X3R3H/arcgis/rest/services/Room_2024/FeatureServer/0/query'
fields='bl_abbr,bl_name,fl_id,fl_name,rm_id,rm_type,ref_lvl,sims_room,sims_building'
buildings='AQ,ASB,BLU,CML,DC,DFA,ECC,EDB,ETA,HAL,LDC,LIB,MBC,RCB,SCB,SCC,SCK,SCP,SECB,SH,SSB,SUB,SWH,TASC1,TASC2,TC,TO,WMC,GAM,DIS1,DIS2,DAC,FPGH'.split(',')
where="bl_abbr IN ("+','.join("'"+b+"'" for b in buildings)+") AND (rm_type IN ('Corridor','Corridor with Ramp','Stairs','Elevator Shaft','Lecture Theatre','Seminar','Classroom','Computer Laboratory','Public Study Area','Public Lounge','Dining','Cafeteria','Library Reading Room','Student Lounge/Lunch Room','Vending Machine Area','Auditorium','Library Stack','Book Stacks','Library Study Area','Library Stacks','Library Non-Stack','Library Service Area','Gallery, Display Room','Theatre','Lobby','Gymnasium','Public Seating','Swimming Pool Areas','Bookstore','Retail Store','Dance Studio') OR rm_cat='CLASSROOM')"
# Open student facilities listed in the Student Society floor plans and room guides.
extras='''(bl_abbr='SUB' and (rm_type IN ('Music Studio','Foyer, Concourse') OR rm_id IN ('3100','3110')
  OR (rm_type='Meeting Room' AND rm_id<>'3331')))
  OR (bl_abbr='WMC' AND rm_id IN ('2810','2820','2830') AND rm_type='Teaching Laboratory')
  OR (bl_abbr='AQ' AND rm_id IN ('4110','4135','4145'))
  OR (bl_abbr='AQ' AND rm_id='5118' AND rm_type='Meeting Room')
  OR (bl_abbr='HAL' AND rm_type='Meeting Room' AND rm_id IN ('111','114','123','126'))
  OR (bl_abbr='EDB' and rm_id IN ('8625','8515')) OR
  (bl_abbr='RCB' and rm_id='6136' AND rm_type='Meeting Room')'''
def get(**params):
 r=requests.get(url,params={'f':'json','outSR':26910,**params},timeout=30);r.raise_for_status()
 d=r.json()
 if 'error' in d:raise ValueError(d['error'])
 return d
if __name__=='__main__':
 Path('ref').mkdir(exist_ok=True)
 out=[]; offset=0
 while True:
  data=get(where=where,outFields=fields,geometryPrecision=3,resultOffset=offset,resultRecordCount=1000,orderByFields='OBJECTID')
  out+=data['features'];offset=len(out)
  if not data.get('exceededTransferLimit') or not data['features']:break
 print(len(out));Path('ref/sfu.json').write_text(json.dumps(out))
 data=get(where=extras,outFields=fields,geometryPrecision=3,orderByFields='OBJECTID')
 Path('ref/student.json').write_text(json.dumps(data['features']))
