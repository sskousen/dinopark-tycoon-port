import ghidra.app.script.GhidraScript; import ghidra.program.model.listing.*; import ghidra.program.model.data.*; import ghidra.program.model.symbol.*; import ghidra.program.model.lang.*; import java.util.*;
public class Sig extends GhidraScript {
  Function fn(String a) throws Exception { var ad=toAddr(a); Function f=getFunctionAt(ad); if(f==null){disassemble(ad); f=createFunction(ad,null);} if(f.isThunk()) f.setThunkedFunction(null); return f; }
  Register r(String n){return currentProgram.getRegister(n);}
  void std(String a,String name,String cc,DataType ret,DataType... ps) throws Exception {
    Function f=fn(a); f.setName(name,SourceType.USER_DEFINED); List<Variable> l=new ArrayList<>(); int i=0; for(DataType d:ps) l.add(new ParameterImpl("a"+(i++),d,currentProgram));
    f.updateFunction(cc,new ReturnParameterImpl(ret,currentProgram),l,Function.FunctionUpdateType.DYNAMIC_STORAGE_FORMAL_PARAMS,true,SourceType.USER_DEFINED);
  }
  public void run() throws Exception {
    DataType L=LongDataType.dataType, I=IntegerDataType.dataType, U=UnsignedLongDataType.dataType;
    for (String a: new String[]{"1000:163f","1000:1ae8"}) { boolean far=a.endsWith("163f"); Function f=fn(a); f.setName(far?"LMUL":"LMULn",SourceType.USER_DEFINED);
      f.setCustomVariableStorage(true); List<Variable> l=new ArrayList<>();
      l.add(new ParameterImpl("x",L,new VariableStorage(currentProgram,r("DX"),r("AX")),currentProgram)); l.add(new ParameterImpl("y",L,new VariableStorage(currentProgram,r("CX"),r("BX")),currentProgram));
      f.updateFunction(far?"__cdecl16far":"__cdecl16near",new ReturnParameterImpl(L,new VariableStorage(currentProgram,r("DX"),r("AX")),currentProgram),l,Function.FunctionUpdateType.CUSTOM_STORAGE,true,SourceType.USER_DEFINED); }
    std("1000:172f","LDIV","__stdcall16far",L,L,L); std("1000:1736","LUDIV","__stdcall16far",U,U,U); std("1000:173e","LMOD","__stdcall16far",L,L,L); std("1000:1746","LUMOD","__stdcall16far",U,U,U);
    std("1000:1b4d","rand16","__cdecl16far",I);
  }
}
