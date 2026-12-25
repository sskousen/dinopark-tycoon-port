import ghidra.app.script.GhidraScript;
import ghidra.program.model.address.*; import ghidra.program.model.lang.*;
import java.math.BigInteger; import java.nio.file.*;
public class Prep extends GhidraScript {
  public void run() throws Exception {
    Register ds=currentProgram.getRegister("DS");
    for (var b: currentProgram.getMemory().getBlocks()) if(b.isInitialized())
      currentProgram.getProgramContext().setValue(ds,b.getStart(),b.getEnd(),BigInteger.valueOf(0x3fd3));
    for (String l: Files.readAllLines(Paths.get(getScriptArgs()[0]))) {
      Address a=toAddr(l.trim()); if(a==null) continue; disassemble(a); if(getFunctionAt(a)==null) createFunction(a,null); }
  }
}
