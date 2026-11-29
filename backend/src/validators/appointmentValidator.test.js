import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAppointment,validateAppointmentUpdate} from './appointmentValidator.js';
const valid={date:'2026-11-12',time:'11:30',doctor:'lek. wet. Anna Kowalska',service:'Kontrola',available:true};
function check(body,update=false){let result={};const req={body};const res={status(code){result.status=code;return this;},json(data){result.data=data;}};(update?validateAppointmentUpdate:validateAppointment)(req,res,()=>{result={status:200,data:req.body};});return result;}
for(const [name,patch] of Object.entries({empty:{service:'   '},long:{service:'X'.repeat(121)},date:{date:'2026-02-30'},time:{time:'25:70'},doctor:{doctor:'   '}})) test('odrzuca '+name,()=>{assert.equal(check({...valid,...patch}).status,400);assert.equal(check(patch,true).status,400);});
test('akceptuje znaki specjalne jako tekst i przycina spacje',()=>{const r=check({...valid,service:'  Badanie <kontrola> & konsultacja  '});assert.equal(r.status,200);assert.equal(r.data.service,'Badanie <kontrola> & konsultacja');});
test('akceptuje rok przestępny i odrzuca pusty PATCH',()=>{assert.equal(check({...valid,date:'2028-02-29'}).status,200);assert.equal(check({},true).status,400);});
