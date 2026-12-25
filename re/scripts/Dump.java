import ghidra.app.script.GhidraScript; import ghidra.app.decompiler.*;
import ghidra.program.model.listing.*; import java.io.*;
public class Dump extends GhidraScript {
  public void run() throws Exception {
    DecompInterface d=new DecompInterface(); d.openProgram(currentProgram); String dir=getScriptArgs()[0]; new File(dir).mkdirs();
    java.util.Map<String,PrintWriter> m=new java.util.TreeMap<>(); int n=0,bad=0;
    for (Function f: currentProgram.getFunctionManager().getFunctions(true)) {
      String seg=f.getEntryPoint().toString().split(":")[0];
      PrintWriter w=m.get(seg); if(w==null){w=new PrintWriter(dir+"/"+seg+".c"); m.put(seg,w);}
      DecompileResults r=d.decompileFunction(f,90,monitor); n++;
      w.println("//==== "+f.getEntryPoint()+" "+f.getName()+" size="+f.getBody().getNumAddresses());
      if(r.decompileCompleted()) w.println(r.getDecompiledFunction().getC()); else {bad++; w.println("// FAILED");}
    }
    for (var w: m.values()) w.close(); println("functions "+n+" failed "+bad);
  }
}
